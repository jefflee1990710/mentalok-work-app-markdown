'use client';
/** @module workmarkdown/structure-panel — submit exact source ranges, never rendered labels. */
import {useMemo} from 'react';
import {structure} from './structure';
import {t} from './labels';
import type {Draft} from './document';

export default function StructurePanel({doc,mode,edit,jump}:{doc:Draft;mode:'toc'|'tasks'|'tables';edit:(operation:string,args:Record<string,unknown>)=>void;jump:(start:number)=>void}) {
  const {sections,tasks,cells}=useMemo(()=>structure(doc.text),[doc.text]);
  const revision=doc.revision;
  return <aside aria-label={t[mode]}>
    {mode==='toc' && sections.map(item=><button key={item.start} style={{paddingInlineStart:item.level*12}} onClick={()=>jump(item.start)}>{item.title || '#'}</button>)}
    {mode==='tasks' && tasks.map(item=><label key={item.start}><input type="checkbox" checked={item.expected!=='[ ]'} onChange={e=>edit('check',{...item,revision,checked:e.target.checked})}/>{item.label}</label>)}
    {mode==='tables' && cells.map(item=>{
      const position=`${item.table} · ${item.row+1}:${item.column+1}`;
      return <form key={`${revision}:${item.start}`} onSubmit={e=>{
        e.preventDefault();
        edit('cell',{...item,revision,replacement:new FormData(e.currentTarget).get('cell')});
      }}><small>{position}</small><input aria-label={position} name="cell" defaultValue={item.expected} maxLength={1024}/><button>{t.apply}</button></form>;
    })}
    {!(mode==='toc'?sections:mode==='tasks'?tasks:cells).length && <small>{t.empty}</small>}
  </aside>;
}
