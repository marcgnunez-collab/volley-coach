/** Accept only real YouTube hosts and a video identifier, never arbitrary embeds. */
export function youtubeVideoId(value){
 const raw=String(value??'').trim();if(/^[\w-]{11}$/.test(raw))return raw;
 try{
  const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port)return null;
  const host=u.hostname.toLowerCase();const parts=u.pathname.split('/').filter(Boolean);
  let id='';
  if(host==='youtu.be')id=parts[0]||'';
  else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)){
   if(u.pathname==='/watch')id=u.searchParams.get('v')||'';
   else if(['embed','shorts','live','v'].includes(parts[0]))id=parts[1]||'';
  }
  return /^[\w-]{11}$/.test(id)?id:null;
 }catch{return null;}
}
