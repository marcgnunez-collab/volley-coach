// V21.2.9: reverse only the exact approved UI changes, preserving frozen migration hashes.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const ledger=JSON.parse(readFileSync(new URL('./dv229-approved-ui.json',import.meta.url),'utf8'));
const digest=s=>createHash('sha256').update(s).digest('hex');
export function restoreDv229Html(html){
 // V21.2.15: reverse only the exact approved Studio navigation changes.
 // V21.51.1: visible texts no longer show the DV4 / Data Volley name; reverse them first (newest edit).
 for(const row of [...(ledger.brandTexts||[])].reverse()){assert.equal(html.split(row.active).length-1,row.count,'Unexpected brand text');html=html.replaceAll(row.active,row.original);}
 // V21.45.0: retired screens are restored only for the frozen migration hashes.
 for(const row of ledger.retiredScreens||[]){assert.equal(html.split(row.active).length-1,row.count,'Unexpected retired screen markup');html=html.replace(row.active,row.original);}
 for(const row of ledger.studioReplacements||[]){assert.equal(html.split(row.active).length-1,row.count,"Unexpected Studio markup");html=html.replaceAll(row.active,row.original);}
 for(const addition of ledger.compoundAdditions||[]){assert.equal(html.split(addition).length,2,"Unexpected compound reference markup");html=html.replace(addition,"");}
 for(const row of ledger.ranges){const at=html.indexOf(row.base);const start=html.indexOf(row.start,at),end=html.indexOf(row.end,start);assert.ok(at>=0&&start>=0&&end>start,'Missing approved DV markup');assert.equal(digest(html.slice(start,end)),row.sha256,'Unapproved DV reference edit');html=html.slice(0,start)+row.original+html.slice(end);}
 for(const row of ledger.replacements){assert.equal(html.split(row.active).length-1,row.count,'Unexpected DV text');html=html.replaceAll(row.active,row.original);}
 return html;
}
export function restoreDv229Inline(body){assert.equal(digest(body),ledger.inline.sha256,'Unapproved DV cheat copy edit');return ledger.inline.original;}
