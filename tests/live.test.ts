import { test, expect, vi } from 'vitest';
import { execute, service, heartbeat } from '../src/live';
import { session } from '../src/session';
vi.mock('@mentalok.io/app-sdk/workflow',()=>({workflow:{run:vi.fn(),state:vi.fn()}}));
import { workflow } from '@mentalok.io/app-sdk/workflow';

function editor() {
  const view=session(()=>{},()=>{});
  view.change({...view.read(), text:'草稿 abc abc',dirty:true});
  return view;
}

test('pending operations resolve against unsaved text at execution and never auto-upload',async()=>{
  const send=vi.fn().mockResolvedValue(undefined);
  const view=editor();
  const token=view.token();
  const request={token,operation:'read',args:{token,limit:2},expires:Date.now()+10000,id:'a'};
  view.change({...view.read(),text:'最新 abc abc'});
  expect(workflow.run).not.toHaveBeenCalled();
  await service(view, request, ()=>true, send);
  expect(send).toHaveBeenCalledWith({operation:'finish',input:{token,id:'a',result:expect.objectContaining({text:'最新'})}});
  await service(editor(),request,()=>true,send);
  await service(view,{...request,args:{token:'wrong'}},()=>true,send);
  view.change({...view.read(),dirty:false});
  await view.load('new.md',new TextEncoder().encode('other'));
  expect(view.token()).not.toBe(token);
  await service(view,request,()=>true,send);
  expect(JSON.stringify(send.mock.calls)).not.toContain('abc');
  await service(view,request,()=>false,send);
  await service(view,{...request,expires:0},()=>true,send);
  expect(send).toHaveBeenCalledTimes(1);
});

test('commit compares revision and exact range, then verifies real readback',()=>{
  const view=editor();
  const args={revision:view.read().revision,start:7,expected:'abc',replacement:'xyz'};
  expect(execute(view,'edit',{...args,expected:'ABC'}).status).toBe('conflict');
  expect(execute(view,'edit',args)).toMatchObject({status:'applied',text:'xyz',dirty:true});
  expect(view.read().text).toBe('草稿 abc xyz');
  view.change({...view.read(),text:'草稿 abc abc'});
  expect(execute(view,'edit',args).status).toBe('conflict');
  expect(execute({...view,change:()=>{}},'edit',{...args,revision:view.read().revision}).status).toBe('unverified');
  expect(execute(editor(),'edit',args).status).toBe('conflict');
});

test('only a registered owner can act; visibility or document changes during registration cancel work',async()=>{
  const view=editor(), token=view.token();
  const request={token,id:'edit',operation:'edit',expires:Date.now()+10000,args:{token,revision:view.read().revision,start:3,expected:'abc',replacement:'xyz'}};
  const grant={status:'owner',token,until:Date.now()+5000,request};
  const send=vi.fn().mockResolvedValueOnce({...grant,readonly:true}).mockResolvedValueOnce(grant).mockResolvedValueOnce(grant);
  await heartbeat(view,()=>true,'',send);
  await heartbeat(editor(),()=>true,'',send);
  let visible=true;
  const pending=heartbeat(view,()=>visible,'',send);
  visible=false;
  await pending;
  expect(view.read().text).toBe('草稿 abc abc');
  expect(send).toHaveBeenCalledTimes(3);
  send.mockResolvedValueOnce(grant);
  expect(await heartbeat(view,()=>true,'',send)).toBe('edit');
  expect(view.read().text).toBe('草稿 xyz abc');
});

test('bounded read/search/outline and invalid edits',()=>{
  const view=editor();
  view.change({...view.read(),text:'# A\n```md\n# fake\n```\n## B\n'+'x'.repeat(5000)});
  expect(execute(view,'outline',{})).toMatchObject({sections:[{title:'A'},{title:'B'}]});
  expect(execute(view,'read',{})).toMatchObject({next:1024});
  expect(execute(view,'search',{query:'x'})).toMatchObject({matches:Array.from({length:20},(_,i)=>view.read().text.indexOf('x')+i)});
  expect(execute(view,'read',{start:-1}).status).toBe('invalid');
  expect(execute(view,'edit',{revision:view.read().revision,start:0,expected:'',replacement:'x'}).status).toBe('invalid');
});
