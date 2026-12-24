import {QUALITY_PRESETS,presetById,pickMime,fmtClock} from './capture-plan.mjs';

/** DV4 §3.3 (pp. 46–47) «Convertir»: add video files with [+], choose the output
 * and the destination file, then [Convertir]. Several files are joined into one.
 * More files can be queued while converting. Runs in real time inside the browser. */
export function convertPlan(files,preset){
 const list=[...(files||[])].filter(f=>f&&(/^video\//.test(String(f.type||''))||/\.(mp4|webm|mov|mkv|m4v)$/i.test(String(f.name||''))));
 const q=presetById(preset);
 return {files:list,width:q.width,height:q.height,fps:q.fps,bitrate:q.bitrate,bytes:list.reduce((n,f)=>n+(Number(f.size)||0),0)};
}
export function outputName(name,ext='webm'){
 const base=String(name||'').trim().replace(/\.[a-z0-9]{2,4}$/i,'').replace(/[^\w.-]+/g,'_').slice(0,60)||'VC_video';
 return base+'.'+ext;
}
const css=`
#vc21330-convert{font:13px Arial,sans-serif;color:#eee;background:#4a4a4a;border:1px solid #111;border-radius:0;padding:0;width:min(700px,96vw)}
#vc21330-convert::backdrop{background:#0008}
#vc21330-convert>header{background:#000;color:#fff;font-weight:700;text-align:center;padding:8px;font-size:15px}
#vc21330-convert .body{padding:12px 14px;background:linear-gradient(#6a6a6a,#555)}
#vc21330-convert table{width:100%;border-collapse:collapse;background:#fff;color:#111;margin:6px 0}
#vc21330-convert th{background:#d8d8d8;text-align:left;padding:3px 6px}#vc21330-convert td{padding:3px 6px;border-top:1px solid #ddd}
#vc21330-convert tr.on td{background:#cfe0ff}#vc21330-convert tr.done td{color:#1a7a2a}
#vc21330-convert button.dv{background:#7a7a7a;color:#fff;border:1px solid #ddd;padding:4px 12px;font:600 12px Arial,sans-serif;cursor:pointer}
#vc21330-convert button.go{background:#1f9a32}
#vc21330-convert .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}
#vc21330-convert select,#vc21330-convert input[type=text]{font:12px Arial,sans-serif;padding:3px 5px}
#vc21330-convert canvas{max-width:240px;background:#000;display:block;margin-top:6px}
#vc21330-convert footer{display:flex;gap:8px;justify-content:flex-end;align-items:center;background:#3a3a3a;padding:8px 10px}
#vc21330-convert footer p{flex:1;margin:0;color:#cfe8cf}
`;
export function openConvert(win){
 const doc=win.document;
 const el=(tag,text='',attrs={})=>{const n=doc.createElement(tag);if(text)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const btn=(text,fn,cls='dv',attrs={})=>{const b=el('button',text,{type:'button',class:cls,...attrs});b.addEventListener('click',fn);return b;};
 let d=doc.getElementById('vc21330-convert');if(d?.open)return d;
 if(!d){d=el('dialog','',{id:'vc21330-convert','aria-labelledby':'vc21330-convert-title'});doc.body.append(d);d.addEventListener('keydown',e=>e.stopPropagation());}
 const queue=[],st={running:false,index:-1,cancel:false};
 const table=el('table'),statusP=el('p','',{'aria-live':'polite'}),canvas=el('canvas');
 const quality=el('select','',{'aria-label':'Salida'});for(const q of QUALITY_PRESETS)quality.append(el('option',q.label,{value:q.id}));quality.value='hd';
 const name=el('input','',{type:'text',value:'VC_video','aria-label':'Archivo de destino'});
 function drawQueue(){
  table.replaceChildren();const h=el('tr');h.append(el('th','#'),el('th','Archivo'),el('th','Tamaño'),el('th',''));table.append(h);
  queue.forEach((f,i)=>{const tr=el('tr','',i===st.index?{class:'on'}:i<st.index?{class:'done'}:{});tr.append(el('td',String(i+1)),el('td',f.name),el('td',(f.size/1048576).toFixed(1)+' MB'));const c=el('td');if(i>st.index)c.append(btn('×',()=>{queue.splice(i,1);drawQueue();},'dv',{'aria-label':'Quitar '+f.name}));tr.append(c);table.append(tr);});
  if(!queue.length){const tr=el('tr');tr.append(el('td','Añade vídeos con [+].',{colspan:'4'}));table.append(tr);}
 }
 const add=btn('+',()=>{const i=el('input','',{type:'file',accept:'video/*',multiple:''});i.addEventListener('change',()=>{const p=convertPlan(i.files,quality.value);queue.push(...p.files);drawQueue();if(queue.length&&name.value==='VC_video')name.value=outputName(queue[0].name).replace(/\.webm$/,'');});i.click();},'dv',{'aria-label':'Añadir vídeo',id:'vc21330-add'});
 async function run(){
  if(st.running||!queue.length){statusP.textContent=queue.length?'Ya se está convirtiendo.':'Añade al menos un vídeo.';return;}
  const q=presetById(quality.value);canvas.width=q.width;canvas.height=q.height;const ctx=canvas.getContext('2d');
  const mime=pickMime(t=>win.MediaRecorder?.isTypeSupported?.(t));
  let audioCtx=null,dest=null;try{audioCtx=new (win.AudioContext||win.webkitAudioContext)();dest=audioCtx.createMediaStreamDestination();}catch{}
  const stream=canvas.captureStream(q.fps);for(const t of dest?.stream?.getAudioTracks?.()||[])stream.addTrack(t);
  const rec=new win.MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:q.bitrate});const chunks=[];rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
  st.running=true;st.cancel=false;st.index=0;rec.start(2000);const t0=Date.now();
  const video=el('video');video.muted=false;video.playsInline=true;
  if(audioCtx&&dest){try{audioCtx.createMediaElementSource(video).connect(dest);}catch{}}
  for(;st.index<queue.length&&!st.cancel;st.index++){
   drawQueue();const f=queue[st.index],url=win.URL.createObjectURL(f);
   statusP.textContent=`Convirtiendo ${st.index+1}/${queue.length}: ${f.name}`;
   try{
    video.src=url;await new Promise((ok,bad)=>{video.onloadedmetadata=ok;video.onerror=()=>bad(Error('No se puede leer '+f.name));});
    await video.play();
    await new Promise(done=>{
     const paint=()=>{if(st.cancel||video.ended){done();return;}const r=Math.min(q.width/video.videoWidth,q.height/video.videoHeight)||1,w=video.videoWidth*r,h=video.videoHeight*r;ctx.fillStyle='#000';ctx.fillRect(0,0,q.width,q.height);ctx.drawImage(video,(q.width-w)/2,(q.height-h)/2,w,h);statusP.textContent=`Convirtiendo ${st.index+1}/${queue.length}: ${f.name} · ${fmtClock(video.currentTime*1000)} / ${fmtClock((video.duration||0)*1000)}`;(video.requestVideoFrameCallback?video.requestVideoFrameCallback(paint):win.requestAnimationFrame(paint));};
     video.onended=()=>done();paint();
    });
   }catch(e){statusP.textContent=String(e?.message||e);}
   finally{video.pause();win.URL.revokeObjectURL(url);}
  }
  await new Promise(ok=>{rec.onstop=ok;rec.stop();});for(const t of stream.getTracks())t.stop();try{await audioCtx?.close();}catch{}
  st.running=false;drawQueue();
  if(st.cancel){statusP.textContent='Conversión cancelada.';return;}
  const blob=new win.Blob(chunks,{type:mime||'video/webm'}),file=outputName(name.value,mime.includes('mp4')?'mp4':'webm'),href=win.URL.createObjectURL(blob),a=el('a','',{href,download:file});doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(href),60000);
  statusP.textContent=`Hecho en ${fmtClock(Date.now()-t0)}: ${file} (${(blob.size/1048576).toFixed(1)} MB).`;queue.splice(0,queue.length);st.index=-1;drawQueue();
 }
 const body=el('div','',{class:'body'});
 const r1=el('div','',{class:'row'});r1.append(add,el('span','Vídeos en cola'));
 const r2=el('div','',{class:'row'});r2.append(el('span','Salida'),quality,el('span','Archivo de destino'),name);
 const r3=el('div','',{class:'row'});r3.append(btn('Convertir',run,'dv go',{id:'vc21330-convert-run'}),btn('Cancelar conversión',()=>{st.cancel=true;}));
 body.append(r1,table,r2,r3,canvas,el('p','La conversión se hace en este equipo a velocidad real: un vídeo de 10 minutos tarda unos 10 minutos. Mantén la ventana abierta.'));
 const foot=el('footer');foot.append(statusP,btn('Cerrar',()=>{if(st.running&&!win.confirm('Hay una conversión en curso. ¿Cancelarla y cerrar?'))return;st.cancel=true;d.close();}));
 d.replaceChildren(el('style',css),el('header','Convertir',{id:'vc21330-convert-title'}),body,foot);drawQueue();d.showModal();return d;
}
