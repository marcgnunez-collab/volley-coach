import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {auditRepository} from './audit-repository.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const report=auditRepository(root);
if(report.errors.length)throw Error(report.errors.join('\n'));
const suites=JSON.parse(readFileSync(new URL('./foundation-suites.json',import.meta.url),'utf8'));
// Bound parallel Chromium launches and CPU contention on shared CI runners.
// Do not retry, skip, or filter failing tests.
const result=spawnSync(process.execPath,['--test','--test-concurrency=2',...suites.map(n=>'tests/foundation/'+n)],{cwd:root,stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
