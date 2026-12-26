/** @module workmarkdown/structure — derive ranges from the same syntax as the preview. */
import { unified } from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import math from 'remark-math';
import type { Nodes } from 'mdast';

const parser=unified().use(parse).use(gfm).use(math);
type Range={start:number;expected:string};
type Section={start:number;end:number;level:number;title:string;heading:string};
export function structure(text:string) {
  const sections:Section[]=[], stack:Section[]=[];
  const cells:(Range & {table:number;row:number;column:number})[]=[];
  const tasks:(Range & {label:string})[]=[];
  let table=0;
  function walk(node:Nodes,root=false) {
    const start=node.position?.start.offset, end=node.position?.end.offset;
    if (start===undefined || end===undefined) return;
    const raw=text.slice(start,end);
    if(root && node.type==='heading') {
      while(stack.length && stack[stack.length-1].level>=node.depth) stack.pop()!.end=start;
      const heading={start,end:text.length,level:node.depth,heading:raw,title:raw.split('\n')[0].replace(/^#{1,6}(?:\s+|$)/,'').replace(/\s+#+\s*$/,'').slice(0,80)};
      sections.push(heading); stack.push(heading);
    }
    if(node.type==='listItem' && typeof node.checked==='boolean') {
      const match=/^(?:[-*+]|\d+[.)])[ \t]+(\[[ xX]\])/.exec(raw);
      if(match) tasks.push({start:start+match[0].length-3,expected:match[1],label:raw.slice(match[0].length).split('\n')[0].trim().slice(0,80)});
    }
    if(node.type==='table') {
      table++;
      node.children.forEach((line,row)=>line.children.forEach((cell,column)=>{
        const a=cell.position!.start.offset!, b=cell.position!.end.offset!;
        const value=text.slice(a,b);
        const prefix=/^\|?[ \t]*/.exec(value)![0].length;
        const expected=value.slice(prefix).replace(/(?<!\\)\|$/,'').trimEnd();
        cells.push({table,row,column,start:a+prefix,expected});
      }));
      return;
    }
    if('children' in node) for(const child of node.children) walk(child,node.type==='root');
  }
  walk(parser.parse(text));
  return {sections,tasks,cells};
}

export function structured(text:string,operation:string,start:number,args:Record<string,unknown>) {
  const {sections,cells,tasks}=structure(text);
  const {expected,replacement,offset=0,limit=1024}=args;
  const invalid={status:'invalid'} as const, conflict={status:'conflict'} as const;
  const section=sections.find(s=>s.start===start);
  if(operation==='outline') {
    const page=sections.filter(s=>s.start>=start);
    return {status:'ok',sections:page.slice(0,10).map(({start,end,level,title})=>({start,end,level,title})),next:page[10]?.start??null} as const;
  }
  if(operation==='items') {
    const page=[...tasks,...cells].filter(item=>item.start>=start).sort((a,b)=>a.start-b.start);
    return {status:'ok',items:page.slice(0,10).map(item=>({...item,expected:item.expected.slice(0,80),size:item.expected.length})),next:page[10]?.start??null} as const;
  }
  if(args.start===undefined) return invalid;
  if(operation==='section') {
    if(!section || typeof offset!=='number'||!Number.isInteger(offset)||offset<0||start+offset>section.end || typeof limit!=='number'||!Number.isInteger(limit)||limit<1||limit>1024) return invalid;
    const end=Math.min(start+offset+limit,section.end);
    return {status:'ok',start,end:section.end,text:text.slice(start+offset,end),next:end<section.end?end-start:null} as const;
  }
  if(typeof expected!=='string'||expected.length>1024) return invalid;
  if(operation==='check') {
    if(typeof args.checked!=='boolean') return invalid;
    if(!tasks.some(t=>t.start===start && t.expected===expected)) return conflict;
    return {status:'patch',expected,replacement:args.checked?'[x]':'[ ]'} as const;
  }
  if(typeof replacement!=='string'||replacement.length>1024||/[\0\r]/.test(replacement)) return invalid;
  if(operation==='cell') {
    if(/[|\n]/.test(replacement)||replacement.endsWith('\\')||replacement.trim()!==replacement) return invalid;
    if(!cells.some(c=>c.start===start && c.expected===expected)) return conflict;
    const revised=text.slice(0,start)+replacement+text.slice(start+expected.length);
    const result=structure(revised).cells;
    if(result.length!==cells.length||!result.some(c=>c.start===start && c.expected===replacement)) return invalid;
    return {status:'patch',expected,replacement} as const;
  }
  if(operation!=='insert_section' && operation!=='replace_section') return invalid;
  const insert=operation==='insert_section';
  if(!section || expected!==(insert?section.heading:text.slice(start,section.end))) return conflict;
  if(!/^#{1,6}[ \t]+\S/.test(replacement) || ((insert||section.end<text.length)&&!replacement.endsWith('\n'))) return invalid;
  const patch=insert?'':expected;
  const revised=text.slice(0,start)+replacement+text.slice(start+patch.length);
  const next=structure(revised).sections;
  if(!next.some(s=>s.start===start) || ((insert||section.end<text.length)&&!next.some(s=>s.start===start+replacement.length))) return invalid;
  return {status:'patch',expected:patch,replacement} as const;
}
