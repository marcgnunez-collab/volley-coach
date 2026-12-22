/* Volley Coach V21.27.0 · Fluidez con muchos partidos guardados.
 * Con varios partidos completos el estado no cabe sin comprimir en localStorage
 * y cada punto lo comprimía y normalizaba entero varias veces, en los dos
 * dispositivos. Aquí se obtiene el MISMO resultado con menos trabajo: ni el
 * formato guardado ni los datos cambian, y si algo falla actúa el original. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root&&root.document)root.VC_LARGE_CLUB_SPEED=api.install(root);
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const VERSION='21.27.0',PREFIX='VC-LZW16-1:',MIN_CHARS=60000,MAX_KNOWN=400;
 /* Mismo LZW de 16 bits que V15.3.1, con un índice numérico en vez de textos. */
 function pack(raw){
  const input=new TextEncoder().encode(raw),out=new Uint16Array(input.length);
  const MASK=0x3ffff,keys=new Int32Array(MASK+1).fill(-1),values=new Uint16Array(MASK+1);
  let next=256,size=0,word=-1;
  for(let i=0;i<input.length;i++){
   const byte=input[i];
   if(word<0){word=byte;continue;}
   const key=word*256+byte;
   let slot=Math.imul(key,0x9e3779b1)>>>14;
   while(keys[slot]!==-1&&keys[slot]!==key)slot=(slot+1)&MASK;
   if(keys[slot]===key){word=values[slot];continue;}
   out[size++]=word;
   if(next<65536){keys[slot]=key;values[slot]=next++;}
   word=byte;
  }
  if(word>=0)out[size++]=word;
  const buf=new Uint8Array(size*2);
  for(let i=0;i<size;i++){buf[2*i]=out[i]&255;buf[2*i+1]=out[i]>>>8;}
  let binary='';for(let i=0;i<buf.length;i+=16384)binary+=String.fromCharCode.apply(null,buf.subarray(i,i+16384));
  return PREFIX+btoa(binary);
 }
 function digest(text){
  let a=0xdeadbeef,b=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (b>>>0).toString(36)+'.'+(a>>>0).toString(36)+'.'+text.length;
 }
 /* Un partido que ya salió igual de la normalización no necesita repetirla. */
 function skipKnown({ready=()=>true,stats={}}={}){
  const known=new Set();stats.reused=0;stats.normalized=0;
  return function(match,normalize){
   if(!match||typeof match!=='object'||!match.id||!Array.isArray(match.sets)||!ready())return normalize(match);
   const text=JSON.stringify(match);
   if(text.length<MIN_CHARS)return normalize(match);
   const id=digest(text);
   if(known.has(id)){stats.reused++;known.delete(id);known.add(id);return JSON.parse(text);}
   const result=normalize(match);stats.normalized++;
   if(JSON.stringify(result)===text){known.add(id);if(known.size>MAX_KNOWN)known.delete(known.values().next().value);}
   return result;
  };
 }
 /* La fecha de guardado cambia siempre; el contenido no. */
 const contentOf=raw=>raw.replace(/"(?:bibliotecaUpdatedAt|updatedAt)":"[^"]*"/,'');
 function skipRepeated(write,{read,stats={}}={}){
  let last=null;stats.repeated=0;
  return function(key,raw){
   if(typeof raw!=='string'||raw.length<MIN_CHARS)return write.apply(this,arguments);
   const id=digest(contentOf(raw));
   if(last&&last.key===key&&last.id===id&&read(key)===last.stored){stats.repeated++;return 'compacto';}
   last=null;
   const mode=write.apply(this,arguments);
   if(mode==='compacto')last={key,id,stored:read(key)};
   return mode;
  };
 }
 function install(win){
  const stats={};
  const swap=(name,make)=>{const original=win[name];if(typeof original==='function')win[name]=make(original);};
  swap('vc1531Pack',original=>raw=>{try{return pack(raw);}catch(_){return original(raw);}});
  swap('vc1531WriteState',original=>skipRepeated(original,{read:key=>win.localStorage.getItem(key),stats}));
  const normalizeMatch=skipKnown({ready:()=>win.document.readyState==='complete',stats});
  return {VERSION,normalizeMatch,diagnostics:()=>({...stats})};
 }
 return {VERSION,pack,digest,skipKnown,skipRepeated,install};
});
