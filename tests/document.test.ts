import { test, expect } from 'vitest';
import { openDocument } from '../src/document';

test('declining discard or typing while confirming never replaces the unsaved draft', async () => {
  let current = {name:'old.md',text:'mine',dirty:true,revision:'2'};
  const read = () => current;
  const file = new TextEncoder().encode('new');
  expect(await openDocument(read,'new.md',file,async()=>false)).toBeNull();
  expect(await openDocument(read,'new.md',file,async()=>{ current = {...current,text:'typing'}; return true; })).toBeNull();
  expect(await openDocument(read,'new.md',file,async()=>true)).toMatchObject({name:'new.md',text:'new',dirty:false});
  await expect(openDocument(read,'new.html',file,async()=>true)).rejects.toThrow();
});
