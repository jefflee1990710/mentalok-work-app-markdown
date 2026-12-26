/** @module workmarkdown/preview */
import Markdown from 'react-markdown';
import gfm from 'remark-gfm';
import math from 'remark-math';
import katex from 'rehype-katex';
import Flow from './Flow';
import type { Root } from 'hast';

// Use source offsets instead of potentially duplicated heading text.
function anchors() {
  return (tree:Root)=>{
    for(const node of tree.children) if(node.type==='element' && /^h[1-6]$/.test(node.tagName) && node.position)
      node.properties.id=`heading-${node.position.start.offset}`;
  };
}

// Use native MathML, no CDN fonts. Untrusted TeX cannot enable URL or HTML commands.
export default function Preview({ text }: { text: string }) {
  return <article className="prose"><Markdown skipHtml remarkPlugins={[gfm,math]}
    rehypePlugins={[anchors,[katex,{trust:false,output:'mathml',maxExpand:100,maxSize:10,strict:'error'}]]}
    components={{
      a: ({children}) => <span>{children}</span>,
      img: ({alt}) => <span>{alt}</span>,
      code: ({className,children}) => className==='language-mermaid' ? <Flow source={String(children)}/> : <code>{children}</code>,
    }}>{text}</Markdown></article>;
}
