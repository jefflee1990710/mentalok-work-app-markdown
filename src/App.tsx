'use client';
import {agentActions} from '@mentalok.io/app-sdk/agent';
/** @module workmarkdown/editor */
import { useEffect, useRef, useState } from 'react';
import Editor, {commands, type ICommand} from '@uiw/react-md-editor/nohighlight';
import { getTheme, onThemeChange } from '@mentalok.io/app-sdk/web';
import { blank, documentLimit, extensions } from './document';
import { hosted, session } from './session';
import { execute } from './live';
import { t,language } from './labels';
import Preview from './Preview';
import StructurePanel from './StructurePanel';

const localized=(command:ICommand,title:string)=>({...command,buttonProps:{...command.buttonProps,title,'aria-label':title}});
const tools=[localized(commands.bold,t.bold),localized(commands.italic,t.italic),localized(commands.code,t.code),localized(commands.checkedListCommand,t.tasks),localized(commands.table,t.tables)];
const modes=[localized(commands.codeEdit,t.source),localized(commands.codeLive,t.split),localized(commands.codePreview,t.preview)];

export default function App() {
  const [doc, render] = useState(blank);
  const [error, warn] = useState('');
  const [panel,setPanel] = useState<'toc'|'tasks'|'tables'|null>(null);
  const [theme, setTheme] = useState(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const [editor] = useState(()=>session(render,warn));
  const picker = useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const stop = editor.start();
    render(editor.read());
    if (hosted) void getTheme().then(setTheme).catch(()=>{});
    const detach = hosted ? onThemeChange(setTheme) : undefined;
    function guard(e:BeforeUnloadEvent) { if (!hosted && editor.read().dirty) e.preventDefault(); }
    window.addEventListener('beforeunload',guard);
    return ()=>{ stop(); detach?.(); window.removeEventListener('beforeunload',guard); };
  },[editor]);
  const act = (task:Promise<void>) => task.catch(()=>warn(t.error));
  function jump(start:number) {
    if (doc.revision!==editor.read().revision) return warn(t.error);
    const textarea=document.querySelector('textarea');
    if (textarea && textarea.offsetWidth) {
      textarea.focus();
      textarea.setSelectionRange(start,start+1);
      const pane=textarea.closest('.w-md-editor-text');
      if(pane) pane.scrollTop=(pane.scrollHeight-pane.clientHeight)*start/Math.max(1,doc.text.length);
    }
    document.getElementById(`heading-${start}`)?.scrollIntoView({block:'start'});
  }
  return <main lang={language} data-color-mode={theme}>
    <header><strong>WorkMarkdown</strong><span title={doc.name}>{doc.dirty ? '● ' : ''}{doc.name}</span>
      {hosted&&<button onMouseDown={e=>e.preventDefault()} onClick={()=>{
        const area=document.querySelector<HTMLTextAreaElement>('.w-md-editor textarea');
        const preview=document.querySelector('.workspace article.prose');
        const selection=window.getSelection();
        const rendered=selection&&!selection.isCollapsed&&preview?.contains(selection.anchorNode)&&preview.contains(selection.focusNode)?selection.toString():'';
        const selected=area&&area.offsetWidth&&area.selectionStart!==area.selectionEnd;
        const start=selected?area.selectionStart:0,end=selected?area.selectionEnd:doc.text.length;
        agentActions({context:[{type:'selection',title:doc.name,range:rendered?'Preview':`${start}–${end}`,text:rendered||doc.text.slice(start,end)}],
          actions:['Rewrite in Markdown. Return only the revised content.','Continue writing','Improve clarity','Make shorter','Expand with details','Translate','Summarize','Generate an outline','Convert to a Markdown table','Generate a checklist','Fix Markdown formatting'],insert:true,
          // Rendered offsets do not correspond to Markdown syntax.
          apply:rendered?undefined:(value,below)=>{
            const text=doc.text.slice(0,below?end:start)+(below?'\n\n':'')+value+doc.text.slice(end);
            if(editor.read().revision!==doc.revision||text.length>documentLimit||text.includes('\0'))throw Error('conflict');
            editor.change({...doc,text,dirty:true});
          }});
      }}>AI</button>}
      <button onClick={()=>void act(editor.load(blank.name,new Uint8Array()))}>{t.create}</button>
      <button onClick={()=>hosted ? void act(editor.open()) : picker.current?.click()}>{t.open}</button>
      <input hidden ref={picker} type="file" accept={extensions.join(',')} onChange={e=>{
        const file = e.target.files?.[0]; e.target.value = '';
        if (file && file.size > 512 * 1024) warn(t.large);
        else if (file) void act(file.arrayBuffer().then(bytes=>editor.load(file.name,new Uint8Array(bytes))));
      }}/>
      <button onClick={()=>void act(editor.save(true))}>{t.html}</button>
      <button onClick={()=>void act(editor.save())}>{hosted ? t.save : t.download}</button>
    </header>
    {error && <div role="alert">{error}<button onClick={()=>warn('')}>{t.close}</button></div>}
    <nav>{(['toc','tasks','tables'] as const).map(id=><button key={id} aria-pressed={panel===id} onClick={()=>setPanel(panel===id?null:id)}>{t[id]}</button>)}</nav>
    <section className="workspace">
      {panel && <StructurePanel mode={panel} doc={doc} jump={jump} edit={(op,args)=>{if(execute(editor,op,args).status!=='applied') warn(t.error);}}/>}
      <Editor value={doc.text} preview="preview" height="100%" visibleDragbar={false} highlightEnable={false} commands={tools} extraCommands={modes}
        textareaProps={{maxLength:documentLimit,'aria-label':t.source,placeholder:t.placeholder}}
        components={{preview:text=><Preview text={text}/>}}
        onChange={value=>{
          const text = value ?? '';
          if (text.length > documentLimit) return warn(t.large);
          if (text !== doc.text && doc.revision===editor.read().revision) editor.change({...doc,text,dirty:true});
        }}/>
    </section>
    <footer>{doc.dirty ? t.dirty : 'Markdown'} · {doc.text.length.toLocaleString()} / {documentLimit.toLocaleString()}</footer>
  </main>;
}
