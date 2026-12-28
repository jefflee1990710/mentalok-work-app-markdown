/** @module workmarkdown/document */
import manifest from '../mentalok.json';
// Keep file imports, textarea edits and live patches on the same UTF-16 budget.
export const documentLimit = 128_000;
export const extensions = manifest.fileAssociations[0].extensions;
import {t} from './labels';
export const blank = { revision:'', name:`${t.untitled}.md`, text:'', dirty:false };
export type Draft = typeof blank;

export async function openDocument(read:()=>Draft, name:string, bytes:Uint8Array, confirm:()=>Promise<boolean>) {
  if (!extensions.some(ext => name.toLowerCase().endsWith(ext)) || name.length > 255) throw Error('請選擇 Markdown 檔案');
  const text = new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r\n?/g,'\n');
  if (text.length > documentLimit) throw Error(t.large);
  if (text.includes('\0')) throw Error(t.error);
  const before = read();
  if (before.dirty && !await confirm()) return null;
  // A dialog may outlive the draft that prompted it.
  return before === read() ? { ...before, name, text, dirty:false } : null;
}
