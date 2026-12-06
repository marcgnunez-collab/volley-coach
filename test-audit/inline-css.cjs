'use strict';
/* Ayudante de pruebas (V20.7.37). index.html ya no lleva CSS inline: los bloques
 * viven en inline-styles-NN.css, cada uno precedido de un comentario marcador con su id
 * original (inline:ID entre guiones). cascade() devuelve, EN ORDEN DE CASCADA, los id de todos los estilos del
 * documento (los críticos que siguen inline y los extraídos). */
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
function cascade(root=ROOT){
 const html=require('../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'..'));
 const order=[],css={};
 for(const m of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>|<link\b[^>]*rel="stylesheet"[^>]*>/gi)){
  if(m[0].toLowerCase().startsWith('<style')){
   const id=(m[1].match(/\bid="([^"]+)"/)||[])[1]||'(sin-id)';
   order.push(id);css[id]=m[2];
  }else{
   const href=(m[0].match(/href="\.\/(inline-styles-\d+\.css)/)||[])[1];
   if(!href)continue;
   const text=require('./canonical-analysis-fixture.cjs').readRuntimeSource(root,href);
   const parts=text.split(/^\/\* ---- inline:(.*?) ---- \*\/\n/m);
   for(let i=1;i<parts.length;i+=2){order.push(parts[i]);css[parts[i]]=parts[i+1];}
  }
 }
 return {
  order,css,
  has:id=>order.includes(id),
  index:id=>order.indexOf(id)
 };
}
module.exports={cascade,ROOT};
