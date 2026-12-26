/** @module workmarkdown/flow — deliberately narrow Mermaid syntax, no HTML or diagram engine. */
export default function Flow({source}:{source:string}) {
  const lines=source.trim().split('\n').map(line=>line.trim().replace(/;$/,'')).filter(Boolean);
  const head=/^(?:flowchart|graph) (LR|TD|TB)$/.exec(lines.shift()??'');
  const fallback=<code>{source}</code>;
  if(!head || !lines.length || lines.length>20) return fallback;
  const nodes=new Map<string,string>();
  const edges:string[][]=[];
  for(const line of lines) {
    const edge=/^([A-Za-z]\w{0,24})(?:\[([^<>\[\]]{1,30})\])?\s*-->\s*([A-Za-z]\w{0,24})(?:\[([^<>\[\]]{1,30})\])?$/.exec(line);
    if(!edge || edge[1]===edge[3]) return fallback;
    for(const i of [1,3]) nodes.set(edge[i],edge[i+1]||nodes.get(edge[i])||edge[i]);
    edges.push([edge[1],edge[3]]);
  }
  // Each directed edge has its own lane to avoid hidden or crossing connections.
  const lr=head[1]==='LR', width=lr?480:230, height=lr?58:120;
  return <svg role="img" aria-label={source} width={width} height={height*edges.length} viewBox={`0 0 ${width} ${height*edges.length}`}>
    {edges.map((pair,i)=><g key={i} transform={`translate(0 ${i*height})`} fill="currentColor">
      {pair.map((id,n)=> <g key={id} transform={`translate(${lr?260*n:5} ${lr?4:74*n})`}>
        <rect x="1" y="1" width="216" height="40" rx="7" stroke="currentColor" fill="none"/>
        <text x="109" y="26" textAnchor="middle" fontSize={Math.min(14,195/nodes.get(id)!.length)}>{nodes.get(id)}</text>
      </g>)}
      <path stroke="currentColor" fill="none" d={lr?'M218 25H259 M251 19L259 25L251 31':'M114 42V74 M108 66L114 74L120 66'}/>
    </g>)}
  </svg>;
}
