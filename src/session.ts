/** @module workmarkdown/session — the local editor owns all unsaved content. */
import { onLifecycle } from '@mentalok.io/app-sdk/web';
import { system } from '@mentalok.io/app-sdk/system';
import { files, type FileHandle } from '@mentalok.io/app-sdk/files';
import { blank, openDocument, type Draft } from './document';
import { listen } from './live';

export const hosted = 'mentalokWeb' in globalThis;
const installed = hosted && !import.meta.env.DEV;
import {t} from './labels';
const discard = () => hosted ? system.confirm(t.discard) : Promise.resolve(window.confirm(t.discard));

export function session(render:(doc:Draft)=>void, warn:(message:string)=>void) {
  // Reopening a view or undoing text must never reuse an earlier revision.
  const prefix = crypto.getRandomValues(new Uint32Array(4)).join('-');
  let counter = 0;
  let current = {...blank,revision:`${prefix}:0`};
  const read = () => current;
  const newToken = () => crypto.getRandomValues(new Uint32Array(4)).join('-');
  let documentToken = newToken();
  const token = () => documentToken;
  let renew: (()=>void) | undefined;
  function change(doc:Draft) {
    if (hosted && doc.dirty !== current.dirty) void system.setUnsaved(doc.dirty).catch(()=>warn(t.error));
    current = {...doc, revision:`${prefix}:${++counter}`};
    render(current);
  }
  async function load(name:string, bytes:Uint8Array) {
    const doc = await openDocument(read, name, bytes, discard);
    if (!doc || doc.revision !== current.revision) throw Error('已取消開啟，保留目前內容');
    documentToken = newToken();
    change(doc);
    renew?.();
  }
  async function receive(file:FileHandle) {
    try { await load(file.name, await files.read(file)); }
    catch (error) { warn(t.error); throw error; }
  }
  return {
    read, change, load, token,
    start() {
      const stop = hosted ? files.onOpen(receive) : undefined;
      const tools = installed ? listen({read,change,token},onLifecycle) : undefined;
      renew = tools?.renew;
      return () => { renew=undefined; stop?.(); tools?.stop(); };
    },
    async open() {
      const file = await files.pickOpen();
      if (file) try { await receive(file); } finally { await files.close(file); }
    },
    async save(html=false) {
      const snapshot = current;
      const content = html ? (await import('./export')).exportHTML(snapshot.text,snapshot.name) : snapshot.text;
      if (snapshot !== current) throw Error(t.error);
      const bytes = new TextEncoder().encode(content);
      let name = html ? snapshot.name.replace(/\.[^.]+$/,'')+'.html' : snapshot.name;
      if (hosted) {
        const file = await files.pickSave(name);
        if (!file) return;
        try { await files.write(file, bytes); name = file.name; } finally { await files.close(file); }
      } else {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([bytes], {type:html?'text/html':'text/markdown'}));
        link.download = name;
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href), 1000);
      }
      // A finished save must not mark subsequent edits clean.
      if (!html && snapshot === current) change({...snapshot, name, dirty:false});
    },
  };
}
