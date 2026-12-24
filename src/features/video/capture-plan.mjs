// DV4 §3.1 (pp. 36–43) «Capture»: recording presets, timed and programmed recording,
// file names and the «last 4 rallies» replay. Pure helpers, no DOM.
export const QUALITY_PRESETS=Object.freeze([
 {id:'sd',label:'SD · 848×480 · 30 fps',width:848,height:480,fps:30,bitrate:5_000_000},
 {id:'hd',label:'HD · 1280×720 · 30 fps',width:1280,height:720,fps:30,bitrate:5_000_000},
 {id:'fhd',label:'Full HD · 1920×1080 · 30 fps',width:1920,height:1080,fps:30,bitrate:5_000_000},
 {id:'fhd60',label:'Full HD · 1920×1080 · 60 fps',width:1920,height:1080,fps:60,bitrate:8_000_000}
]);
export const presetById=id=>QUALITY_PRESETS.find(p=>p.id===id)||QUALITY_PRESETS[1];
const hm=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(s||'').trim());if(!m)return null;const h=+m[1],mi=+m[2];return h<24&&mi<60?{h,mi}:null;};
/** Recording plan. mode 'record': duration «hh:mm» from now. mode 'program': start and end «HH:MM» today (end after midnight goes to the next day). */
export function planCapture({mode='record',duration='03:00',start='',end='',now=new Date()}={}){
 const t=now.getTime();
 if(mode==='record'){
  const d=hm(duration);if(!d||d.h*60+d.mi<1)return {error:'Escribe el tiempo de grabación como hh:mm (mínimo 00:01).'};
  return {startAt:t,stopAt:t+(d.h*60+d.mi)*60000};
 }
 const a=hm(start),b=hm(end);if(!a||!b)return {error:'Escribe la hora de inicio y de fin como HH:MM.'};
 const day=new Date(now);day.setSeconds(0,0);
 const at=x=>{const z=new Date(day);z.setHours(x.h,x.mi,0,0);return z.getTime();};
 let s=at(a),e=at(b);
 if(s<t-60000)s+=86400000;
 if(e<=s)e+=86400000*Math.ceil((s-e+1)/86400000);
 if(e-s>12*3600000)return {error:'La programación no puede durar más de 12 horas.'};
 return {startAt:Math.max(s,t),stopAt:e,programmed:true};
}
export function fmtClock(ms){const n=Math.max(0,Math.floor((Number(ms)||0)/1000));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');}
export function recordingName(m,now=new Date(),ext='webm'){
 const safe=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40);
 const date=String(m?.date||'').match(/^\d{4}-\d{2}-\d{2}/)?.[0]||now.toISOString().slice(0,10);
 const time=String(now.getHours()).padStart(2,'0')+String(now.getMinutes()).padStart(2,'0');
 return ['VC',date,time,safe(m?.opponent)||'Partido'].join('_')+'.'+ext;
}
export function pickMime(isSupported){
 for(const t of ['video/mp4;codecs=avc1','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'])if(isSupported?.(t))return t;
 return '';
}
/** «Last 4 rallies» (p. 38): seconds to rewind the delayed video for each of the last closed rallies.
 * delay: current live-delay seconds, buffer: seconds kept, preroll: seconds before the serve. */
export function lastRallyReplays(m,{now=Date.now(),delay=6,buffer=120,count=4,preroll=2}={}){
 const rallies=[];
 for(const s of Array.isArray(m?.sets)?m.sets:[])for(const r of Array.isArray(s?.rallies)?s.rallies:[])if(r&&(r.winner==='ours'||r.winner==='opponent'))rallies.push({set:Number(s.number),r});
 return rallies.slice(-count).reverse().map(({set,r},i)=>{
  const started=Date.parse(String(r.startedAt||'')),ended=Date.parse(String(r.endedAt||''));
  const ago=(now-started)/1000+preroll;
  const ok=Number.isFinite(started)&&ago>0&&ago<=buffer;
  return {index:i+1,set,winner:r.winner,score:r.scoreAfter||null,seconds:ok?Math.max(1,ago-delay):null,length:Number.isFinite(ended)&&Number.isFinite(started)?Math.max(1,(ended-started)/1000):null,available:ok};
 });
}
