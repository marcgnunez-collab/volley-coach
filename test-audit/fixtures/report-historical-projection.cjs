const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const original=fs.readFileSync(path.join(__dirname,'v20751-report-layout-reference.mjs'),'utf8');
function historicalReportProjection(pdf){
 pdf=require('./tactical-historical-projection.cjs').historicalTacticalProjection(pdf);
 const start='/* VC2078_SCOUT_REPORT_LAYOUT_BEGIN: exact V7.5.7 HTML bodies, read-only. */';
 const end='/* VC2078_SCOUT_REPORT_LAYOUT_END */';
 const tail='export const reportLayout=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages});\nexport {v2079CreateReportHelpers as createReportHelpers};\n';
 assert.ok(original.endsWith(tail));
 const body=original.slice(original.indexOf('*/\n')+3,-tail.length);
 const block=start+'\n;(()=>{\n"use strict";\n'+body+'window.VC_SCOUT_REPORT_LAYOUT_2078=Object.freeze({VERSION:"20.7.8",pureOnly:true,officialHTML:v757OfficialHTML,proPages:v757ProPages});\n})();\n'+end;
 const a=pdf.indexOf(start),b=pdf.indexOf(end);
 assert.ok(a>=0&&b>a);return pdf.slice(0,a)+block+pdf.slice(b+end.length);
}
module.exports={historicalReportProjection,original};
