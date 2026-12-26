import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';

function worker() {
  let now = 100, state = {text:'legacy draft'}, id = 0;
  const run = runInNewContext(readFileSync('public/automation.js','utf8')+'\nrun',{Date:{now:()=>now}});
  return {
    state:()=>state, advance:ms=>{now+=ms;},
    call(operation,args) {
      const input = ['register','leave','finish'].includes(operation) ? args : args === undefined ? '' : JSON.stringify(args);
      const response = run({operation,input,state,runId:String(++id)});
      state=response.state;
      return response.output;
    }
  };
}

test('active-view policy: unique visible owner, empty discovery, nonempty input must bind token',()=>{
  expect(JSON.parse(readFileSync('public/automation.json','utf8')).toolContext).toBe('active-view');
  const w=worker();
  expect(w.call('read').status).toBe('inactive');
  w.call('register',{token:'A'});
  expect(w.call('read').token).toBe('A');
  expect(w.call('read',{}).status).toBe('inactive');
  expect(w.call('edit',{token:'B'}).status).toBe('inactive');
  w.call('register',{token:'B'});
  expect(w.state().views).toHaveLength(2);
  expect(w.call('read',{token:'A'}).status).toBe('inactive');
  w.call('leave',{token:'B'});
  expect(w.call('read').token).toBe('A');
  w.advance(5000);
  expect(w.call('read').status).toBe('inactive');
});

test('host awaitEditor response is token-bound, busy while pending and expires',()=>{
  const w=worker(), token='A';
  w.call('register',{token});
  const {awaitEditor:id}=w.call('read',{token,limit:3});
  expect(id).toBeTruthy();
  expect(w.state()).not.toHaveProperty('text');
  expect(w.call('edit',{token}).status).toBe('busy');
  expect(w.call('result',{id}).status).toBe('inactive');
  expect(w.call('result',{token,id}).status).toBe('pending');
  expect(w.call('register',{token}).request.id).toBe(id);
  const result={status:'ok',text:'abc'};
  expect(w.call('finish',{token:'B',id,result}).status).toBe('expired');
  w.call('finish',{token,id,result});
  expect(w.state().response).toMatchObject({id,output:{...result,token}});
  expect(w.call('result',{token:'B',id}).status).toBe('inactive');
  expect(w.call('result',{token,id})).toMatchObject(result);
  w.advance(31000);
  w.call('register',{token});
  expect(w.call('result',{token,id}).status).toBe('expired');
});

test('a suspended view cannot renew and execute an old ticket after lease expiry',()=>{
  const w=worker(), token='A';
  w.call('register',{token});
  expect(w.call('edit',{token}).awaitEditor).toBeTruthy();
  w.advance(5001);
  expect(w.call('register',{token}).request).toBeNull();
});

test('leave cancels ticket and a new document cannot inherit a late response',()=>{
  const w=worker();
  w.call('register',{token:'A'});
  const {awaitEditor:id}=w.call('edit',{token:'A'});
  w.call('leave',{token:'A'});
  expect(w.call('register',{token:'B'}).request).toBeFalsy();
  expect(w.call('finish',{token:'A',id,result:{status:'applied'}}).status).toBe('expired');
  expect(w.call('result',{id,token:'B'}).status).toBe('expired');
});
