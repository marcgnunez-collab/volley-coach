// Test-only projections. All original digests remain fixed.
const assert=require('node:assert/strict');
function reverse(source,rows){
 for(const row of rows){assert.equal(source.split(row.active).length,2,'Unexpected change in approved DV source');source=source.replace(row.active,()=>row.original);}
 return source;
}
function core(source){return reverse(source,require('./dv229-approved-core.json'));}
function workspace(name,source){const rows=require('./dv229-approved-workspaces.json')[name];return rows?reverse(source,rows):source;}
function designStyle(source){return reverse(source,require('./vc2140-style-migration.json'));}
module.exports={core,workspace,designStyle};
