import {test,expect,vi} from 'vitest';

test('export anchors use real offsets and HTML download never clears unsaved state',async()=>{
  const view=draft('# First\n\n## Second');
  const before=view.read();
  expect(exportHTML(before.text,'demo')).toContain('id="heading-9"');
  const anchor={click:vi.fn(),download:'',href:''};
  vi.stubGlobal('document',{createElement:()=>anchor});
  try {
    await view.save(true);
    expect(anchor.download).toMatch(/\.html$/);
    expect(view.read()).toBe(before);
  } finally {vi.unstubAllGlobals();}
});
import {session} from '../src/session';
import {execute} from '../src/live';
import {structure} from '../src/structure';
import {exportHTML} from '../src/export';
import {locale,labels} from '../src/labels';

function draft(text:string){
  const view=session(()=>{},()=>{});
  view.change({...view.read(),text,dirty:true});
  return view;
}

test('section includes descendants but stops before a peer, guards insert and replace',()=>{
  const text='# A\n## B\ntext\n# C\n';
  const view=draft(text);
  const revision=view.read().revision;
  const expected='# A\n## B\ntext\n';
  expect(execute(view,'section',{start:0})).toMatchObject({text:expected,next:null});
  expect(execute(view,'replace_section',{start:0,expected:'# A',revision,replacement:'# Z\n'}).status).toBe('conflict');
  expect(execute(view,'insert_section',{start:0,expected:'# A',revision,replacement:'# X\n'}).status).toBe('applied');
  expect(view.read().text).toBe('# X\n'+text);
  expect(execute(view,'replace_section',{start:4,expected,revision,replacement:'# Z\n'}).status).toBe('conflict');
  expect(execute(view,'replace_section',{start:4,expected,revision:view.read().revision,replacement:'# Z\n'}).status).toBe('applied');
  expect(view.read().text).toBe('# X\n# Z\n# C\n');
  expect(execute(draft('# A\n'+'x'.repeat(1400)),'section',{start:0,offset:1024})).toMatchObject({text:'x'.repeat(380)});
});

test('GFM positions target real cells and tasks, not code samples',()=>{
  const text='```\n- [ ] fake\n```\n\n- [ ] real\n\n| A | B |\n|---|---|\n| a\\|b | z |';
  const view=draft(text);
  const {tasks,cells}=structure(text);
  expect(tasks).toHaveLength(1);
  expect(cells.map(c=>c.expected)).toEqual(['A','B','a\\|b','z']);
  expect(execute(view,'check',{...tasks[0],revision:view.read().revision,checked:true}).status).toBe('applied');
  expect(view.read().text).toContain('- [x] real');
  const args={...cells[2],revision:view.read().revision};
  expect(execute(view,'cell',{...args,replacement:'x|y'}).status).toBe('invalid');
  expect(execute(view,'cell',{...args,replacement:'new'}).status).toBe('applied');
  expect(view.read().text).toContain('| new | z |');
  expect(execute(view,'cell',{...args,replacement:'bad'}).status).toBe('conflict');
});

test('offline math and flowcharts export without executable content or network resources',()=>{
  const html=exportHTML('```mermaid\nflowchart LR\nA[One] --> B[Two]\n```\n\n$x^2$\n\n![x](https://example.org)\n\n<script>alert(1)</script>\n\n$\\href{https://example.org}{bad}$','</title><img src=x>');
  expect(html).toContain('<svg');
  expect(html).toContain('<math');
  expect(html).toContain('&lt;img src=x&gt;');
  expect(html).not.toMatch(/<script|<img|<iframe|<[^>]+\s(?:href|src)=/i);
  expect(exportHTML('```mermaid\nflowchart LR\nclick A "https://example.org"\n```','x')).not.toContain('<svg');
});

test('twelve complete locales including host Chinese variants',()=>{
  expect(Object.keys(labels)).toHaveLength(12);
  for(const row of Object.values(labels)) expect(row.length).toBe(labels.en.length);
  expect(locale('zh-HK')).toBe('zh-Hant');
  expect(locale('zh-CN')).toBe('zh-Hans');
  expect(locale('pt-BR')).toBe('pt');
  expect(locale('xx')).toBe('en');
});
