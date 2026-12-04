const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const reference=fs.readFileSync(path.join(__dirname,'v20713-tactical-registry-reference.js.txt'),'utf8');
const names=['scoutV640ActionRowsByRally','scoutV640DistributionEvents','scoutV640FilterAttacks','scoutV650Attacks','scoutV640FilterDistribution','scoutV650FilterSetter','scoutV650FilterAttacker'];
function historicalTacticalProjection(source){
 const start='/* VC209_TACTICAL_CORE_BEGIN */',end='/* VC209_TACTICAL_CORE_END */\n';
 const a=source.indexOf(start),b=source.indexOf(end,a);
 if(a<0)return source;assert.ok(b>a);
 let result=source.slice(0,a)+source.slice(b+end.length);
 for(const name of names){const begin=`/* VC20713_FN_BEGIN:${name} */\n`,finish=`\n/* VC20713_FN_END:${name} */`;const x=result.indexOf(begin),y=result.indexOf(finish,x),u=reference.indexOf(begin),v=reference.indexOf(finish,u);assert.ok(x>=0&&y>x&&u>=0&&v>u);assert.equal(result.slice(x+begin.length,y),`const ${name}=vc209TacticalCore.${name};`);result=result.slice(0,x+begin.length)+reference.slice(u+begin.length,v)+result.slice(y);}
 return result;
}
module.exports={historicalTacticalProjection,reference,names};
