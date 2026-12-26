'use strict';
/* PostgreSQL desechable con lo mínimo de Supabase: roles, auth.uid(), RLS y
 * `volley_state`. Solo escucha en un socket local. Devuelve null si el equipo
 * no tiene PostgreSQL instalado. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const BASE=`
create role anon nologin; create role authenticated nologin;
create schema auth; grant usage on schema auth to authenticated,anon;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create table public.volley_state(user_id uuid primary key,state STATE_TYPE not null,updated_at STAMP_TYPE);
alter table public.volley_state enable row level security;
grant select,insert,update on public.volley_state to authenticated;
create policy own on public.volley_state to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
`;
function binaries(){
 const base='/usr/lib/postgresql';
 const found=fs.existsSync(base)?fs.readdirSync(base).sort((a,b)=>Number(b)-Number(a)).map(v=>path.join(base,v,'bin')):[];
 return found.find(dir=>['initdb','pg_ctl','psql'].every(f=>fs.existsSync(path.join(dir,f))))||null;
}
function start({stateType='jsonb',stampType='timestamptz'}={}){
 const bin=binaries();if(!bin)return null;
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vc-pg-'));
 // PostgreSQL se niega a arrancar como root.
 const owner=process.getuid?.()===0?{uid:Number(spawnSync('id',['-u','nobody']).stdout),gid:Number(spawnSync('id',['-g','nobody']).stdout)}:{};
 if(owner.uid)fs.chownSync(dir,owner.uid,owner.gid);
 const run=(command,args,options={})=>{
  const r=spawnSync(path.join(bin,command),args,{encoding:'utf8',maxBuffer:1<<28,cwd:dir,...owner,...options});
  if(r.error||r.status!==0){const e=Error(command+': '+(r.error?.message||r.stderr));e.sqlstate=/ERROR:\s+([0-9A-Z]{5}):/.exec(r.stderr||'')?.[1]||'';throw e;}
  return r.stdout;
 };
 const data=path.join(dir,'data');
 run('initdb',['-D',data,'-U','postgres','-A','trust','--no-sync','-E','UTF8','--locale=C']);
 run('pg_ctl',['-D',data,'-w','-l',path.join(dir,'log'),'-o',`-k ${dir} -c listen_addresses='' -c fsync=off -c timezone=UTC`,'start'],{stdio:'ignore'});
 const sql=text=>run('psql',['-h',dir,'-U','postgres','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose','-qAtX'],{input:text});
 const literal=v=>v===null?'null':"'"+(typeof v==='string'?v:JSON.stringify(v)).replace(/'/g,"''")+"'";
 // Igual que PostgREST: rol `authenticated` y la sesión del usuario.
 const as=(user,text)=>sql(`begin; set local role authenticated; set local "request.jwt.claim.sub"=${literal(user)};\n${text};\ncommit;`).trim();
 const stop=()=>{try{run('pg_ctl',['-D',data,'-m','immediate','stop'],{stdio:'ignore'});}finally{fs.rmSync(dir,{recursive:true,force:true});}};
 try{sql(BASE.replace('STATE_TYPE',stateType).replace('STAMP_TYPE',stampType));}catch(e){stop();throw e;}
 return {sql,as,literal,stop,
  put:(user,state,stamp)=>as(user,`insert into public.volley_state values(${literal(user)},${literal(state)},${literal(stamp)}) on conflict(user_id) do update set state=excluded.state,updated_at=excluded.updated_at`),
  row:user=>{const out=as(user,`select jsonb_build_object('state',state,'updated_at',updated_at) from public.volley_state where user_id=${literal(user)}`);return out?JSON.parse(out):null;},
  push:(user,from,to,patch)=>JSON.parse(as(user,`select public.vc2150_push(${literal(from)},${literal(to)},${literal(patch)})`)),
  since:(user,from)=>JSON.parse(as(user,`select public.vc2150_since(${literal(from)})`))};
}
module.exports={start};
