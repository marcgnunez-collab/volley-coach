/* Canonical Scouting mutations. All host dependencies are explicit parameters.
 * The compatibility shell owns DOM, persistence, and legacy state normalization. */

export function saveScoutRallyEdit({v680EditContext,v20577EditorGuard,document,v20577Lane,v20577CurrentRally,v680ParseCode,alert,v20577EditorStats,scoutNow,scoutSave,scoutV680Backup,scoutV680OpenSetEditor}){
  const c=v680EditContext;
  if(c?.mode!=='rally'||!v20577EditorGuard(c))return false;
  const {match:m,rally:r}=c.v20577Scope;
  const codes=c.actions.map((action,i)=>({
    oldAction:action,
    raw:document.getElementById(`scout-v680-edit-code-${i}`)?.value||action.code
  }));
  const lane=v20577Lane();let parsedCount=0,plan=null;
  if(lane&&typeof lane.prepare==='function'){
    try{
      plan=lane.prepare({scope:c.v20577Scope,
        current:()=>v20577CurrentRally(c),codes,
        parse(raw,oldAction){parsedCount++;return v680ParseCode(raw,m,oldAction);}
      });
      if(!plan||typeof plan.ok!=='boolean'||
         (plan.ok&&(!Array.isArray(plan.actions)||plan.actions.length!==codes.length)))
        throw Error('El adaptador devolvió una corrección incompatible.');
    }catch(error){
      if(parsedCount)throw error; // Never interpret a code twice after a partial run.
      plan=null;
    }
  }
  if(!plan){
    if(!v20577EditorGuard(c))return false;
    const edited=[];
    for(let i=0;i<codes.length;i++){
      const parsed=v680ParseCode(codes[i].raw,m,codes[i].oldAction);
      if(parsed.error){
        alert(`Acción ${i+1}: ${parsed.error}`);
        document.getElementById(`scout-v680-edit-code-${i}`)?.focus();return false;
      }
      parsed.action.seq=i+1;edited.push(parsed.action);
    }
    plan={ok:true,actions:edited};
    v20577EditorStats.classicSaves++;
  }else v20577EditorStats.typedSaves++;
  if(!plan.ok){
    if(plan.kind==='stale')v20577EditorStats.stale++;
    else v20577EditorStats.blocked++;
    alert(plan.kind==='invalid'?`Acción ${plan.index+1}: ${plan.error}`:
      plan.error||'No se pudo guardar la corrección.');
    if(plan.kind==='invalid')document.getElementById(`scout-v680-edit-code-${plan.index}`)?.focus();
    return false;
  }
  if(!v20577EditorGuard(c))return false;
  // Only the legacy owner commits, persists, backs up and refreshes.
  r.actions=plan.actions;
  r.editedAt=scoutNow();r.editCount=(Number(r.editCount)||0)+1;
  scoutSave();scoutV680Backup('rally-edit',true);scoutV680OpenSetEditor(c.setNo);
  return true;
}
