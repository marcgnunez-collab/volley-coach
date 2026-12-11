/** Native per-team coordinate frame: x left→right, y baseline→net, 0.5..3.5.
 * No zone-centre interpolation. A deviation is an explicit observed point. */
const teams=['ours','opponent'];
const grid=[[4,3,2],[7,8,9],[5,6,1]];
export function courtPoint(value){
 if(!value||!Number.isFinite(value.x)||!Number.isFinite(value.y)||value.x<.5||value.x>3.5||value.y<.5||value.y>3.5)return null;
 return {x:value.x,y:value.y};
}
export function pointToken(value){
 const p=courtPoint(value);if(!p)return null;
 const col=Math.min(2,Math.floor(p.x-.5)),row=p.y>=2.5?0:p.y>=1.5?1:2;
 const right=p.x>=col+1,front=p.y>=3-row;
 return String(grid[row][col])+(front?(right?'B':'C'):(right?'A':'D'));
}
export function boardPoint(u,v){
 if(!Number.isFinite(u)||!Number.isFinite(v)||u<0||u>1||v<0||v>1)return null;
 const team=v>=.5?'ours':'opponent';
 return {team,x:team==='ours'?.5+3*u:3.5-3*u,y:team==='ours'?6.5-6*v:.5+6*v};
}
export function boardPosition(team,p){
 const c=courtPoint(p);if(!teams.includes(team)||!c)return null;
 return team==='ours'?{u:(c.x-.5)/3,v:(6.5-c.y)/6}:{u:(3.5-c.x)/3,v:(c.y-.5)/6};
}
const fits=(point,zone)=>{const token=pointToken(point);return !!token&&/^[1-9][A-D]?$/.test(String(zone||''))&&token.startsWith(String(zone));};
const error=message=>({error:message});
export function preciseZones(action){
 const path=['S','A'].includes(action?.skill);
 return path?{path,origin:action.startZone||'',destination:action.endZone||''}:{path,contact:action?.contactZone||(['R','D'].includes(action?.skill)?action.endZone||action.startZone:action?.startZone||action?.endZone)||''};
}
export function preparePreciseEdit(old,item,points){
 if(!old||!item||String(old.id)!==String(item.originId)||old.code!==item.code||Object.keys(item.advanced||{}).length)return error('Selecciona un contacto original sin otros cambios pendientes.');
 if(!teams.includes(old.team)||!['S','A','R','D','B','E','F','C'].includes(old.skill))return error('Fundamento o equipo no reconocido.');
 const zones=preciseZones(old),other=old.team==='ours'?'opponent':'ours';
 if(zones.path){
  if(old.endCone||old.locationMode==='cones')return error('El destino por cono requiere una conversión independiente.');
  const start=courtPoint(points?.start),end=courtPoint(points?.end),deviation=points?.deviation==null?null:courtPoint(points.deviation);
  if(!start||!end||points.start.team!==old.team||points.end.team!==other||!fits(start,zones.origin)||!fits(end,zones.destination))return error('Marca origen y destino en los campos y zonas ya registrados.');
  if(points.deviation!=null&&(!deviation||old.skill!=='A'||!teams.includes(points.deviation.team)))return error('El desvío solo se admite como punto observado de ataque.');
  return {fields:{startCoordinate:start,endCoordinate:end,deviationCoordinate:deviation?{...deviation,team:points.deviation.team}:null}};
 }
 const contact=courtPoint(points?.contact);
 if(!contact||points.contact.team!==old.team||!fits(contact,zones.contact))return error('Marca el contacto en su campo y zona registrada.');
 return {fields:{contactCoordinate:contact}};
}
export function validatePreciseDraft(old,item,next){
 const plan=preparePreciseEdit(old,item,item.preciseCourt);
 if(plan.error)return plan;
 if(next.team!==old.team||next.skill!==old.skill||next.code!==old.code||next.startZone!==old.startZone||next.endZone!==old.endZone||next.contactZone!==old.contactZone)return error('El código o las zonas cambiaron. Reabre el contacto.');
 return {action:{...next,...plan.fields}};
}
