/** @module workmarkdown/live — only the visible editor can resolve an agent ticket. */
import { workflow } from '@mentalok.io/app-sdk/workflow';
import { documentLimit, type Draft } from './document';
import { structured } from './structure';

type Editor = { read():Draft; change(doc:Draft):void };
type Ticket = { id:string; token:string; operation:string; expires:number; args:Record<string,unknown> };
type View = Editor & {token():string};
type Registration = {status?:string; readonly?:boolean; token?:string; until?:number; request?:Ticket};
const invalid = {status:'invalid'};

export function execute(editor:Editor, operation:string, args:Ticket['args']) {
  const current = editor.read();
  const {text, revision, dirty, name} = current;
  const info = {status:'ok', revision, dirty, name, length:text.length};
  const {start=0, limit=1024, query} = args;
  let {expected,replacement}=args;
  if (typeof start !== 'number' || !Number.isInteger(start) || start < 0 || start > text.length) return invalid;
  if (operation === 'read') {
    if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 1024) return invalid;
    return {...info, start, text:text.slice(start,start+limit), next:start+limit < text.length ? start+limit : null};
  }
  if (operation === 'search') {
    if (typeof query !== 'string' || !query || query.length > 256) return invalid;
    const matches:number[] = [];
    let at = text.indexOf(query,start);
    while (at !== -1 && matches.length < 20) {
      matches.push(at);
      at = text.indexOf(query,at+query.length);
    }
    return {...info, matches, next:at === -1 ? null : at};
  }
  if(operation!=='edit') {
    const action=structured(text,operation,start,args);
    if(action.status!=='patch') return {...info,...action};
    expected=action.expected;
    replacement=action.replacement;
  }
  if (args.start === undefined || typeof expected !== 'string' || (operation==='edit' && !expected) || expected.length > 1024 ||
      typeof replacement !== 'string' || replacement.length > 1024 || replacement === expected || /[\0\r]/.test(replacement)) return invalid;
  // Compare and commit in one synchronous turn. Never acknowledge a proposed value without reading back.
  if (args.revision !== revision || !text.startsWith(expected,start)) return {...info,status:'conflict'};
  const updated = text.slice(0,start) + replacement + text.slice(start+expected.length);
  if (updated.length > documentLimit) return invalid;
  editor.change({...current,text:updated,dirty:true});
  const after = editor.read();
  if (after.revision === revision || after.text !== updated || !after.dirty) return {status:'unverified'};
  return {status:'applied', revision:after.revision, dirty:after.dirty, start, text:after.text.slice(start,start+replacement.length)};
}

export async function service(editor:View, request:Ticket | null, visible:()=>boolean, send=workflow.run) {
  const token=editor.token();
  if (!request?.operation || !request.id || request.token !== token || request.args?.token !== token || !(request.expires > Date.now()) || !visible()) return;
  const result = execute(editor,request.operation,request.args);
  await send({operation:'finish',input:{token,id:request.id,result}});
}

// workflow.state() is also readable by non-owners. Only a successful register may deliver work.
export async function heartbeat(editor:View, visible:()=>boolean, lastId:string, send=workflow.run) {
  if (!visible()) return lastId;
  const token=editor.token();
  const grant=await send({operation:'register',input:{token}}) as Registration | null;
  if (!visible() || editor.token() !== token || !grant || grant.readonly || grant.status !== 'owner' ||
      grant.token !== token || !(Number(grant.until)>Date.now()) || !grant.request || grant.request.id === lastId) return lastId;
  await service(editor,grant.request,visible,send);
  return grant.request.id;
}

export function listen(editor:View, lifecycle:(callback:(state:'visible'|'hidden'|'disposed')=>void)=>()=>void) {
  let stopped=false, shown=true, timer:number, lastId='', active='', epoch=0;
  const visible = () => !stopped && shown && !document.hidden;
  const leave = async (token:string) => {
    try { await workflow.run({operation:'leave',input:{token}}); } catch { /* Lease expires independently. */ }
  };
  async function poll(turn:number) {
    if (turn !== epoch || !visible()) return;
    active=editor.token();
    let delay=650;
    try {
      const id=await heartbeat(editor,()=>turn===epoch && visible(),lastId);
      if (turn===epoch) lastId=id;
    } catch { delay=1500; }
    if (turn===epoch && visible()) timer=window.setTimeout(()=>void poll(turn),delay);
  }
  function renew() {
    const turn=++epoch;
    window.clearTimeout(timer);
    const previous=active;
    active='';
    if (previous) void leave(previous).then(()=>poll(turn));
    else void poll(turn);
  }
  const detach=lifecycle(state=>{shown=state==='visible'; renew();});
  document.addEventListener('visibilitychange',renew);
  window.addEventListener('pagehide',renewOnHide);
  function renewOnHide() { shown=false; renew(); }
  renew();
  return {renew,stop(){stopped=true; detach(); document.removeEventListener('visibilitychange',renew); window.removeEventListener('pagehide',renewOnHide); renew();}};
}
