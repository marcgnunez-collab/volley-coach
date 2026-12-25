/** DV4 §3.2 (pp. 44–46) «Streaming»: 1 · Transmitir streaming, 2 · Abrir streaming.
 * Uses the existing remote camera link of the app (a phone or another computer
 * transmits, the scouting computer opens it). */
const css=`
#vc21330-stream{font:13px Arial,sans-serif;color:#eee;background:#4a4a4a;border:1px solid #111;border-radius:0;padding:0;width:min(640px,96vw)}
#vc21330-stream::backdrop{background:#0008}
#vc21330-stream>header{background:#000;color:#fff;font-weight:700;text-align:center;padding:8px;font-size:15px}
#vc21330-stream .body{padding:12px 14px;background:linear-gradient(#6a6a6a,#555);display:grid;grid-template-columns:1fr 1fr;gap:10px}
#vc21330-stream fieldset{border:1px solid #8a8a8a;padding:8px 10px;margin:0}
#vc21330-stream legend{color:#ddd}
#vc21330-stream p{font-size:12px;color:#ddd;margin:6px 0}
#vc21330-stream button.dv{background:#1f9a32;color:#fff;border:1px solid #ddd;padding:5px 12px;font:600 12px Arial,sans-serif;cursor:pointer}
#vc21330-stream footer{display:flex;gap:8px;justify-content:flex-end;align-items:center;background:#3a3a3a;padding:8px 10px}
#vc21330-stream footer p{flex:1;margin:0;color:#cfe8cf}
`;
export function openStreaming(win){
 const doc=win.document;
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);if(text)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const btn=(text,fn,attrs={})=>{const b=el('button',text,{type:'button',class:'dv',...attrs});b.addEventListener('click',fn);return b;};
 let d=doc.getElementById('vc21330-stream');if(!d){d=el('dialog','',{id:'vc21330-stream','aria-labelledby':'vc21330-stream-title'});doc.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());}
 const status=el('p','',{'aria-live':'polite'});
 const remote=()=>{try{win.VC_VIDEO_CONNECTION_HUB_1920?.chooseSource?.('remote');return true;}catch{return false;}};
 const tx=el('fieldset');tx.append(el('legend','1 · Transmitir streaming'),el('p','Copia el enlace de cámara y ábrelo en el móvil o en el ordenador que tiene la cámara. Ese equipo transmite el vídeo a este.'),btn('Copiar enlace de cámara',async()=>{remote();try{await win.vcRemotePrepare?.();await win.vcRemoteCopyLink?.();status.textContent='Enlace copiado. Ábrelo en el equipo que transmite.';}catch(e){status.textContent='No se ha podido preparar el enlace: '+(e?.message||e);}},{id:'vc21330-stream-tx'}));
 const rx=el('fieldset');rx.append(el('legend','2 · Abrir streaming'),el('p','Recibe en este equipo el vídeo que transmite el otro. Después puedes usar la repetición con retardo.'),btn('Abrir streaming',async()=>{remote();try{await win.vcRemoteReconnect?.();status.textContent='Esperando el vídeo del equipo que transmite.';}catch(e){status.textContent='No se ha podido abrir: '+(e?.message||e);}},{id:'vc21330-stream-rx'}));
 const body=el('div','',{class:'body'});body.append(tx,rx);
 const foot=el('footer');foot.append(status,btn('Cerrar',()=>d.close()));
 d.replaceChildren(el('style',css),el('header','Streaming',{id:'vc21330-stream-title'}),body,el('p','Para ver el streaming con otro reproductor (por ejemplo VLC) hace falta un servidor en la red local; la app usa su propia conexión directa entre equipos.',{style:'margin:0;padding:6px 14px;background:#555;font-size:12px'}),foot);
 if(!d.open)d.showModal();return d;
}
