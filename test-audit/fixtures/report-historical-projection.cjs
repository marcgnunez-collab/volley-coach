const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {restoreCleanup}=require('./vc21530-cleanup.cjs');
const original=fs.readFileSync(path.join(__dirname,'v20751-report-layout-reference.mjs'),'utf8');
// Only the approved V21.17.5 report workspace is removed when reconstructing old snapshots.
// The V21.17.4 digest was independently reproduced by reversing the V21.17.5 patch.
function stripPrintWorkspace(pdf){
 const start='/* VC21173_PRINT_WORKSPACE_BEGIN */\n',end='/* VC21173_PRINT_WORKSPACE_END */\n';
 const a=pdf.indexOf(start);if(a<0)return pdf;
 const endAt=pdf.indexOf(end,a+start.length);
 assert.ok(endAt>=a+start.length&&pdf.indexOf(start,a+1)<0&&pdf.indexOf(end,endAt+end.length)<0);
 const b=endAt+end.length;
 const sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
 assert.ok(['d0d69cb340044de615c5617088fd0fdd91d83a677a083404d5aca1f83b28debc','aeaea3650445a81793c8f8075b732f533aac5be3a8f85aebd45d8d7e72fbf5d0'].includes(sha(pdf.slice(a,b))),'exact approved print workspace');
 return pdf.slice(0,a)+pdf.slice(b);
}
function historicalReportProjection(pdf){
 pdf=restoreCleanup('011-v5115-pdf-rosters-script.js',pdf);
 pdf=require('./tactical-historical-projection.cjs').historicalTacticalProjection(stripPrintWorkspace(pdf));
 const start='/* VC2078_SCOUT_REPORT_LAYOUT_BEGIN: exact V7.5.7 HTML bodies, read-only. */';
 const end='/* VC2078_SCOUT_REPORT_LAYOUT_END */';
 const tail='export const reportLayout=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages});\nexport {v2079CreateReportHelpers as createReportHelpers};\n';
 assert.ok(original.endsWith(tail));
 const body=original.slice(original.indexOf('*/\n')+3,-tail.length);
 const block=start+'\n;(()=>{\n"use strict";\n'+body+'window.VC_SCOUT_REPORT_LAYOUT_2078=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages});\n})();\n'+end;
 const a=pdf.indexOf(start),b=pdf.indexOf(end);
 assert.ok(a>=0&&b>a);return pdf.slice(0,a)+block+pdf.slice(b+end.length);
}
// V21.51.1: approved visible-text edits (no DV4 / Data Volley name), reversed newest first.
const brandRows=require('../../scripts/dv229-approved-ui.json').reportBrandTexts||[];
function restoreReportBrandTexts(text,strict=false){
 for(const row of [...brandRows].reverse()){
  if(strict)assert.equal(text.split(row.active).length-1,row.count,'Unexpected report brand text: '+row.active);
  text=text.split(row.active).join(row.original);
 }
 return text;
}
// Exact approved report-only replacement, for the later tactical migration digest.
// Both the active and archived blocks are authenticated; all other bytes are tested unchanged.
function restoreProfessionalReportBlock(pdf){
 pdf=restoreCleanup('011-v5115-pdf-rosters-script.js',pdf);
 pdf=stripPrintWorkspace(pdf);
 const start='/* VC2078_SCOUT_REPORT_LAYOUT_BEGIN:',end='/* VC2078_SCOUT_REPORT_LAYOUT_END */';
 const a=pdf.indexOf(start),b=pdf.indexOf(end,a)+end.length;
 assert.ok(a>=0&&b>a&&pdf.indexOf(start,a+1)<0);
 const fixture=require('./vc21171-report-layout-history.json'),sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
 assert.equal(sha(restoreReportBrandTexts(pdf.slice(a,b),true)),fixture.activeSha256,'exact approved professional report block');
 const archived=require('node:zlib').gunzipSync(Buffer.from(fixture.originalGzip,'base64')).toString('utf8');
 assert.equal(sha(archived),fixture.originalSha256,'historical report block checksum');
 return pdf.slice(0,a)+archived+pdf.slice(b);
}
module.exports={historicalReportProjection,original,restoreProfessionalReportBlock,restoreReportBrandTexts};
