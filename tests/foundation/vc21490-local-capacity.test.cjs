'use strict';
// V21.49.0 · A whole season must fit in the browser, and every state saved before must still open.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const codec=text=>{const scope={TextEncoder,TextDecoder,btoa,atob};vm.runInNewContext(text+';this.pack=vc1531Pack;this.unpack=vc1531Unpack;this.deflated=()=>typeof vc2149Deflated==="number"?vc2149Deflated:0;',scope);return scope;};
const part=read('legacy-src/training/02-local-storage-and-club-model.js.part');
const now=codec(part.slice(part.indexOf('const VC1531_PACK_PREFIX'),part.indexOf('function vc1531ReadState')));
const before=codec(read('tests/foundation/fixtures/vc1531-lzw-codec.txt'));// exact V15.3.1 – V21.48.0 codec
let seed=7;const random=n=>(seed=Math.imul(seed,1103515245)+12345>>>0)%n;
const contact=(m,i)=>({id:3e15+m*1e6+i,uid:'dvw_'+(3e15+m)+'_'+(3e15+m*1e6+i),seq:i%6+1,team:random(2)?'ours':'opponent',playerId:4e15+random(1e12),playerLabel:'',playerNameSnapshot:'Jugador Ñ '+random(24),playerNumberSnapshot:random(24)+1,skill:'SREABDF'[random(7)],evaluation:'#+!-/='[random(6)],code:random(25)+'A'+'#+!-/='[random(6)]+random(10)+random(10),phase:'K'+(random(2)+1),rotation:random(6)+1,opponentRotation:random(6)+1,startZone:String(random(9)+1),endZone:String(random(9)+1),contactZone:'',createdAt:'2026-10-01T18:'+String(random(60)).padStart(2,'0')+':00.000Z',scoutMs:random(7e6),videoTime:null,videoAction:null,dvCoordinates:{start:null,middle:null,end:null},validationWarnings:[],blockers:'',setTempo:'',attackCode:'',setterCall:'',opponentPlayerUid:''});
const season=n=>JSON.stringify({equiposData:{infantil:{scoutingMatches:Array.from({length:n},(_,m)=>({id:m+1,opponent:'Rival '+m,sets:[{number:1,rallies:Array.from({length:180},(_,r)=>({id:r,actions:Array.from({length:6},(_,i)=>contact(m,r*6+i))}))}]}))}}});

test('states saved by any earlier version are read unchanged',()=>{
 for(const raw of ['{}','Ñandú 🏐 é',season(1)])assert.equal(now.unpack(before.pack(raw)),raw);
});
test('the new packed state returns exactly what was saved',()=>{
 for(const raw of ['','a','{}','Ñandú 🏐 é \u0000 fin',...Array.from({length:40},(_,k)=>'x'.repeat(k)+k),season(2)])assert.equal(now.unpack(now.pack(raw)),raw);
});
test('an earlier version refuses the new state instead of opening it empty',()=>{
 const packed=now.pack(season(1));
 assert.ok(packed.startsWith('VC-LZW16-1:'),'the earlier loader stops only on this prefix');
 assert.throws(()=>before.unpack(packed));
});
test('a damaged state is reported, never returned as good data',()=>{
 const packed=now.pack(season(1));
 assert.throws(()=>now.unpack(packed.slice(0,-200)));
 const at=packed.length>>1;assert.throws(()=>now.unpack(packed.slice(0,at)+String.fromCharCode(packed.charCodeAt(at)^64)+packed.slice(at+1)));
});
test('forty full matches fit in the browser storage',()=>{
 const raw=season(40),packed=now.pack(raw);
 assert.ok(raw.length>25e6);
 assert.ok(packed.length<4e6,packed.length+' characters');
 assert.ok(!/[\ud800-\udfff]/.test(packed),'no broken surrogates in storage');
 assert.equal(now.unpack(packed)===raw,true);
});
test('saving one more point only compresses the match that changed',()=>{
 const raw=season(30);now.pack(raw);
 const state=JSON.parse(raw),last=state.equiposData.infantil.scoutingMatches[29];last.sets[0].rallies[179].actions.push(contact(29,99999));
 const next=JSON.stringify(state);
 const full=codec(part.slice(part.indexOf('const VC1531_PACK_PREFIX'),part.indexOf('function vc1531ReadState'))).pack(next);
 const scope=now.deflated();const packed=now.pack(next);
 assert.ok(now.deflated()-scope<raw.length/10,'recompressed '+(now.deflated()-scope));
 assert.equal(packed,full,'reuse cannot change what is stored');
 assert.equal(now.unpack(packed)===next,true);
});
test('a very long match with 2,775 coded contacts can be imported',()=>{
 const audit=require('../../208-vc19320-compatibility-audit.js'),safety=require('../../129-vc1633-exchange-safety.js');
 const row=(code,set)=>[code,'','','','','','','12.00.00',set,1,1,1,'','',1,2,3,4,5,6,1,2,3,4,5,6].join(';');
 const lines=['[3DATAVOLLEYSCOUT]','FILEFORMAT: 2.0','[3MATCH]','21/04/2018;12.00.00;2018;Test;','[3TEAMS]','H;Home team;3','V;Away team;0','[3SET]',...Array(3).fill('True;8-0;16-0;21-0;25-0;20')];
 for(const side of ['H','V']){lines.push('[3PLAYERS-'+side+']');for(let i=1;i<=6;i++)lines.push([side==='H'?0:1,i,i,i,i,'','','','p'+i,'S',side+i,'','S'].join(';'));}
 lines.push('[3SCOUT]');
 for(let s=1;s<=3;s++){for(let i=1;i<=25;i++){lines.push(row('*01SH+',s));for(let k=0;k<9;k++)lines.push(row('a02DH#',s),row('a03AH-',s),row('*04DH#',s),row('*05AH-',s));lines.push(row('*p'+String(i).padStart(2,'0')+':00',s));}lines.push(row('**'+s+'set',s));}
 const res=audit.nativeDVW(audit.parseDVW(lines.join('\n')),'home');
 assert.equal(res.contacts,2775);assert.ok(JSON.stringify(res.match).length>1750000);assert.ok(safety.validMatch(res.match));
});
