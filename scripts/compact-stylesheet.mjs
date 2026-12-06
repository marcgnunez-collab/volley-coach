/* Build-only CSS compaction. Preserve original sources and cascade order.
 * PostCSS parses strings, URLs, custom properties and nested rules; do not
 * use regexes to rewrite selector or declaration values. No source writes. */
import postcss from 'postcss';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {STYLE_SOURCES,CANONICAL_ASSET_SOURCES} from './publication-policy.mjs';

const GROUPS=new Set(['media','supports','container']);
const plainRule=node=>node.type==='rule'&&node.nodes.length>0&&node.nodes.every(n=>n.type==='decl');
// Include raw spelling (including comments and hacks) and importance.
const declarationKey=d=>JSON.stringify([d.prop,d.raws.value?.raw??d.value,d.important===true,d.raws.important??null]);
const selectorKey=rule=>JSON.stringify([rule.selector,rule.raws.selector?.raw??null]);
function prune(container,stats){
 // Compare only rules at the same nesting level. Conditional groups are
 // processed independently; an intervening known group does not change the
 // priority of two identical unconditional declarations. Unknown at-rules,
 // layers, keyframes and nested style rules are barriers.
 const seen=new Map();
 for(const node of [...container.nodes].reverse()){
  if(node.type==='comment')continue;
  if(!plainRule(node)){
   if(node.type==='atrule'&&node.nodes&&GROUPS.has(node.name.toLowerCase()))prune(node,stats);
   else seen.clear();
   continue;
  }
  const key=selectorKey(node),later=seen.get(key)??new Set();
  for(const d of [...node.nodes].reverse()){
   // Do not touch custom properties or declarations with legacy hacks.
   if(!/^[a-zA-Z][\w-]*$/.test(d.prop)||d.raws.before?.trim()||!/^\s*:\s*$/.test(d.raws.between??':'))continue;
   const exact=declarationKey(d);
   if(later.has(exact)){d.remove();stats.duplicateDeclarations++;}
   else later.add(exact);
  }
  seen.set(key,later);
  if(!node.nodes.length){node.remove();stats.emptyRules++;}
 }
}
export function compactStylesheet(source,name='stylesheet.css'){
 const input=Buffer.isBuffer(source)?source.toString('utf8'):source;
 const ast=postcss.parse(input,{from:name});
 const stats={duplicateDeclarations:0,emptyRules:0,comments:0};
 prune(ast,stats);
 ast.walk(node=>{
  // Only standalone comments in rule lists. Preserve all embedded comments,
  // legal notices and comments in declaration lists (including CSS hacks).
  if(node.type==='comment'&&(node.parent.type==='root'||node.parent.type==='atrule'&&GROUPS.has(node.parent.name.toLowerCase()))&&
   !/^!|@license|@preserve|copyright|SPDX-License/i.test(node.text.trim())){
   node.remove();stats.comments++;return;
  }
  // Indentation between complete nodes is not a selector or value token.
  if(typeof node.raws.before==='string'&&/^\s*$/.test(node.raws.before))node.raws.before='';
 });
 if(typeof ast.raws.after==='string'&&/^\s*$/.test(ast.raws.after))ast.raws.after='';
 const compact=ast.toString()+'\n';
 // A stylesheet with little whitespace may already be smaller unchanged.
 const css=Buffer.byteLength(compact)<Buffer.byteLength(input)?compact:input;
 return {css,stats:css===input?{duplicateDeclarations:0,emptyRules:0,comments:0}:stats,sourceBytes:Buffer.byteLength(input),publishedBytes:Buffer.byteLength(css)};
}
export function readPublishedCanonicalAsset(root,name){
 if(!Object.hasOwn(CANONICAL_ASSET_SOURCES,name))throw Error('Unknown canonical asset: '+name);
 const source=readFileSync(path.join(root,CANONICAL_ASSET_SOURCES[name]));
 return Object.hasOwn(STYLE_SOURCES,name)?Buffer.from(compactStylesheet(source,name).css,'utf8'):source;
}
