// Read-only gate for the 135 documented requirements. This validates the ledger,
// not the functional equivalence of Volley Coach and the commercial application.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const baseHeader=['ID','Área','Apartado y página DV4','Función','Estado preliminar','Evidencia VC','Criterio de cierre','Validación DV4'];
const trackerHeader=[...baseHeader,'Última entrega','Prueba de implementación','Cierre de equivalencia'];
const statuses=new Set(['Base localizada','Parcial','No localizada','Por verificar','Integración externa','Implementación local; validación E2E pendiente']);
// Strict semicolon CSV, including BOM, quoted semicolons, escaped quotes and newlines.
export function parseLedger(text){
 const source=text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
 const rows=[];let row=[],field='',quoted=false,closed=false;
 function pushField(){row.push(field);field='';closed=false;}
 function pushRow(){pushField();rows.push(row);row=[];}
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(quoted){if(c==='"'){if(source[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
  if(c===';'){pushField();continue;}
  if(c==='\n'){pushRow();continue;}
  if(closed)throw Error('Unexpected text after quoted CSV field at row '+(rows.length+1));
  if(c==='"'){if(field)throw Error('Unexpected quote at row '+(rows.length+1));quoted=true;continue;}
  field+=c;
 }
 if(quoted)throw Error('Unclosed quoted CSV field');
 if(field||closed||row.length)pushRow();
 return rows;
}
export function inspectParity(baseline,tracker){
 const errors=[],counts={},items=[];
 const check=(text,header,label)=>{
  const rows=parseLedger(text);if(JSON.stringify(rows.shift())!==JSON.stringify(header))errors.push(label+': invalid header');
  if(rows.length!==135)errors.push(label+': expected 135 requirements, got '+rows.length);
  const map=new Map();for(const [i,row] of rows.entries()){
   if(row.length!==header.length){errors.push(`${label}: row ${i+2}, ${row[0]}, expected ${header.length} fields, got ${row.length}`);continue;}
   if(row.some(x=>!x.trim()))errors.push(label+': empty field '+row[0]);
   if(map.has(row[0]))errors.push(label+': duplicate '+row[0]);
   map.set(row[0],row);
  }
  for(let i=1;i<=135;i++){const id='DV4-'+String(i).padStart(3,'0');if(!map.has(id))errors.push(label+': missing '+id);}
  return map;
 };
 try{
  const b=check(baseline,baseHeader,'baseline'),t=check(tracker,trackerHeader,'tracker');
  for(const [id,row] of t){
   const original=b.get(id);if(!original){errors.push('Unknown '+id);continue;}
   if(row[1]!==original[1]||row[3]!==original[3]||!row[2].startsWith(original[2]))errors.push('Changed baseline identity or reference: '+id);
   if(!statuses.has(row[4]))errors.push('Unrecognized status '+id+': '+row[4]);
   counts[row[4]]=(counts[row[4]]||0)+1;
   // This release has no paired DV4 outputs or direct application comparison.
   // Changing the policy to certify parity requires an explicit evidence schema.
   if(row[7]!=='Pendiente'||!row[10].startsWith('Pendiente'))errors.push('Unverified equivalence claim: '+id);
   items.push({id,area:row[1],function:row[3],status:row[4],lastDelivery:row[8],evidence:row[9],remaining:row[10]});
  }
 }catch(error){errors.push(error.message);}
 return {errors,total:items.length,counts,certifiedEquivalent:0,items};
}
export function auditParity(dir=root){return inspectParity(...['baseline','tracker'].map(n=>readFileSync(path.join(dir,`docs/parity/dv4-functional-${n}.csv`),'utf8')));}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=auditParity();if(!process.argv.includes('--details'))delete report.items;
 console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
}
