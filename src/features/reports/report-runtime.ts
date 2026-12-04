/* V20.7.50 — lazy, read-only report API. Classic installations already have the
 * synchronous adapter; Vite imports the standalone ESM only when PDF is requested.
 * Do not import the layout as a value here: the domain library must stay small. */
import type {reportLayout} from './match-report-layout.mjs';
export const REPORT_MODULE_FILE='vc20750-report-layout.mjs';
export type MatchReportLayout=typeof reportLayout;
export type ReportLoader=Readonly<{VERSION:'20.7.50';load:()=>Promise<MatchReportLayout>}>;
export type MatchReportWindow={document?:{baseURI:string};VC_SCOUT_REPORT_LAYOUT_2078?:MatchReportLayout;VC_REPORT_LOADER_20750?:ReportLoader};
export type ReportImporter=(url:string)=>Promise<{reportLayout:MatchReportLayout}>;
const defaultImporter:ReportImporter=(url)=>import(/* @vite-ignore */ url);
function compatible(value:MatchReportLayout|undefined):value is MatchReportLayout {
 return value?.VERSION==='20.7.8'&&value.pureOnly===true&&typeof value.officialHTML==='function'&&typeof value.proPages==='function';
}
export function installMatchReportLoader(win:MatchReportWindow,importer:ReportImporter=defaultImporter):ReportLoader {
 const existing=win.VC_REPORT_LOADER_20750;
 if(existing?.VERSION==='20.7.50'&&typeof existing.load==='function')return existing;
 let pending:Promise<MatchReportLayout>|undefined,attempt=0;
 const load=():Promise<MatchReportLayout>=>{
  if(compatible(win.VC_SCOUT_REPORT_LAYOUT_2078))return Promise.resolve(win.VC_SCOUT_REPORT_LAYOUT_2078);
  if(!pending)pending=Promise.resolve().then(async()=>{
   if(!win.document?.baseURI)throw Error('Informes: falta la URL de la aplicación');
   const url=new URL(REPORT_MODULE_FILE,win.document.baseURI);
   // Failed module requests may be remembered by browsers. A new URL permits retry;
   // the release-specific SW can still resolve the cached canonical path offline.
   if(attempt++)url.searchParams.set('retry',String(attempt-1));
   const module=await importer(url.href);
   if(!compatible(module?.reportLayout))throw Error('Informes: módulo incompatible');
   if(!compatible(win.VC_SCOUT_REPORT_LAYOUT_2078))win.VC_SCOUT_REPORT_LAYOUT_2078=module.reportLayout;
   return win.VC_SCOUT_REPORT_LAYOUT_2078;
  }).catch(error=>{pending=undefined;throw error;});
  return pending;
 };
 const api:ReportLoader=Object.freeze({VERSION:'20.7.50',load});
 win.VC_REPORT_LOADER_20750=api;
 return api;
}
