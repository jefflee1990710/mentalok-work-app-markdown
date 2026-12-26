/** @module workmarkdown/export — generate a static copy from the guarded preview, never the editor DOM. */
import {renderToStaticMarkup} from 'react-dom/server';
import Preview from './Preview';

export function exportHTML(text:string,name:string) {
  return '<!doctype html>'+renderToStaticMarkup(<html><head><meta charSet="utf-8"/>
    <meta httpEquiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"/>
    <title>{name}</title><style>{'body{max-width:52rem;margin:3rem auto;padding:0 2rem;line-height:1.6;font-family:system-ui;overflow-wrap:anywhere}pre{overflow:auto}table{border-collapse:collapse}td,th{padding:.4rem;border:1px solid #999}'}</style></head>
    <body><Preview text={text}/></body></html>);
}
