// Test-only projections. All original digests remain fixed.
const assert=require('node:assert/strict');
function reverse(source,rows){
 for(const row of rows){assert.equal(source.split(row.active).length,2,'Unexpected change in approved DV source');source=source.replace(row.active,()=>row.original);}
 return source;
}
function retiredPresentation(name,source){
 const rows=require('./vc2149-retired-presentation.json')[name]||[];
 for(const row of rows){
  const original=row.originalGzip?require('node:zlib').gunzipSync(Buffer.from(row.originalGzip,'base64')).toString('utf8'):row.original;
  if(row.sha256)assert.equal(require('node:crypto').createHash('sha256').update(original).digest('hex'),row.sha256,'Historical decorative fixture checksum');
  source=reverse(source,[{active:row.active,original}]);
 }
 return source;
}
function core(source){return reverse(reverse(source,require('./dv2193-matchup.json')),require('./dv229-approved-core.json'));}
function linkedEdit(source){
 // Reverse the latest approved editor changes first; preserve frozen digests.
 source=reverse(source,require('./dv21718-precise-court.json'));
 source=reverse(source,require('./dv21715-bulk-edit.json'));
 return reverse(source,require('./dv21713-linked-edit.json'));
}
function workspace(name,source){if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv21150-worksheet.json'));if(name==='191-vc19310-professional-analysis-architecture.js')source=reverse(source,require('./dv21150-architecture.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv21149-worksheet.json'));if(name==='191-vc19310-professional-analysis-architecture.js')source=reverse(source,require('./dv21149-architecture.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2148-worksheet.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2147-worksheet.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2146-worksheet.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2145-worksheet.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2144-worksheet.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2143-worksheet.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2142-worksheet.json'));if(name==='200-vc19318-worksheets-reports-pro.js')source=reverse(source,require('./dv2140-worksheet.json'));if(name==='198-vc193161-distribution-intelligence.js')source=reverse(source,require('./dv21134-call-colors.json'));if(name==='206-vc193195-professional-tactical-tables.js')source=reverse(source,require('./dv21131-advanced-combination.json'));if(name==='206-vc193195-professional-tactical-tables.js')source=reverse(source,require('./dv21130-combination-tactical.json'));if(name==='206-vc193195-professional-tactical-tables.js')source=reverse(source,require('./dv21123-zone-tactical.json'));if(name==='206-vc193195-professional-tactical-tables.js')source=reverse(source,require('./dv21122-directions-tactical.json'));if(name==='206-vc193195-professional-tactical-tables.js')source=reverse(source,require('./dv21121-directions-tactical.json'));if(name==='191-vc19310-professional-analysis-architecture.js')source=reverse(source,require('./dv21120-directions-architecture.json'));if(name==='206-vc193195-professional-tactical-tables.js')source=reverse(source,require('./dv21120-directions-tactical.json'));if(name==='206-vc193195-professional-tactical-tables.js')source=reverse(source,require('./dv21110-zone-chart.json'));if(name==='198-vc193161-distribution-intelligence.js')source=reverse(reverse(reverse(reverse(reverse(reverse(source,require('./dv21105-advanced-setter.json')),require('./dv21104-connections.json')),require('./dv21103-setter-calls.json')),require('./dv21102-consecutive-distribution.json')),require('./dv21101-reception-distribution.json')),require('./dv21100-setter-position.json'));if(name==='196-vc19315-scouting-editor-pro.js')source=linkedEdit(source);source=retiredPresentation(name,source);const rows=require('./dv229-approved-workspaces.json')[name];return rows?reverse(source,rows):source;}
function designStyle(source){source=reverse(source,require('./dv21130-combination-style.json'));source=reverse(source,require('./dv21123-zone-style.json'));source=reverse(source,require('./dv21122-directions-style.json'));source=reverse(source,require('./dv21121-directions-style.json'));source=reverse(source,require('./dv21120-directions-style.json'));source=reverse(source,require('./dv21110-zone-style.json'));return reverse(retiredPresentation('vc2071-professional-workspaces-unified.css',source),require('./vc2140-style-migration.json'));}
module.exports={core,workspace,designStyle,retiredPresentation,linkedEdit};
