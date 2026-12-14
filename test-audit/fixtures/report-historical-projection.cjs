const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const original=fs.readFileSync(path.join(__dirname,'v20751-report-layout-reference.mjs'),'utf8');
// Only the new report workspace is removed when reconstructing old snapshots.
function stripPrintWorkspace(pdf){
 const start='/* VC21173_PRINT_WORKSPACE_BEGIN */\n',end='/* VC21173_PRINT_WORKSPACE_END */\n';
 const a=pdf.indexOf(start);if(a<0)return pdf;
 const b=pdf.indexOf(end,a)+end.length;
 assert.ok(b>a&&pdf.indexOf(start,a+1)<0&&pdf.indexOf(end,b)<0);
 const sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
 assert.equal(sha(pdf.slice(a,b)),'8cf6b57cba76cabc5db4e1deb1c5b4b717804ef38d7ed46bd540fd6a7f70fc57','exact approved print workspace');
 return pdf.slice(0,a)+pdf.slice(b);
}
function historicalReportProjection(pdf){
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
// Exact approved report-only replacement, for the later tactical migration digest.
// Both the active and archived blocks are authenticated; all other bytes are tested unchanged.
function restoreProfessionalReportBlock(pdf){
 pdf=stripPrintWorkspace(pdf);
 const start='/* VC2078_SCOUT_REPORT_LAYOUT_BEGIN:',end='/* VC2078_SCOUT_REPORT_LAYOUT_END */';
 const a=pdf.indexOf(start),b=pdf.indexOf(end,a)+end.length;
 assert.ok(a>=0&&b>a&&pdf.indexOf(start,a+1)<0);
 const fixture=require('./vc21171-report-layout-history.json'),sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
 assert.equal(sha(pdf.slice(a,b)),fixture.activeSha256,'exact approved professional report block');
 const archived=require('node:zlib').gunzipSync(Buffer.from(fixture.originalGzip,'base64')).toString('utf8');
 assert.equal(sha(archived),fixture.originalSha256,'historical report block checksum');
 return pdf.slice(0,a)+archived+pdf.slice(b);
}
module.exports={historicalReportProjection,original,restoreProfessionalReportBlock};
