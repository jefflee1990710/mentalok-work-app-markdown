import { test, expect } from 'vitest';
import { blank, openDocument } from '../src/document';
import { execute } from '../src/live';

test('large project guides open in full and support targeted live edits', async () => {
  const text = '# Guide\n' + 'abc\n'.repeat(13000) + 'end';
  const load = (value:string) => openDocument(()=>blank,'AGENTS.md',new TextEncoder().encode(value),async()=>false);
  let draft = (await load(text))!;
  expect(draft.text).toBe(text);
  const editor = {read:()=>draft, change:(next:typeof draft)=>{draft={...next,revision:'1'};}};
  expect(execute(editor,'edit',{start:text.length-3,expected:'end',replacement:'done',revision:draft.revision}).status).toBe('applied');
  expect(draft.text.endsWith('done')).toBe(true);
  await expect(load('x'.repeat(128001))).rejects.toThrow();
});

test('declining discard or typing while confirming never replaces the unsaved draft', async () => {
  let current = {name:'old.md',text:'mine',dirty:true,revision:'2'};
  const read = () => current;
  const file = new TextEncoder().encode('new');
  expect(await openDocument(read,'new.md',file,async()=>false)).toBeNull();
  expect(await openDocument(read,'new.md',file,async()=>{ current = {...current,text:'typing'}; return true; })).toBeNull();
  expect(await openDocument(read,'new.md',file,async()=>true)).toMatchObject({name:'new.md',text:'new',dirty:false});
  await expect(openDocument(read,'new.html',file,async()=>true)).rejects.toThrow();
});
