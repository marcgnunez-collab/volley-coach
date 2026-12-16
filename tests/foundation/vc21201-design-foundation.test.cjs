'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {launch}=require('../e2e/chromium.cjs');
const {readIndexHtml}=require('../../scripts/html-source.mjs');
const {STYLE_SOURCES}=require('../../scripts/publication-policy.mjs');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const css=read(STYLE_SOURCES['vc2071-professional-workspaces-unified.css']);
const rows=require('../../test-audit/fixtures/vc21201-design-foundation.json');
test('design changes are exact, scoped and reversible without weakening historical checks',()=>{
 for(const row of rows){assert.equal(css.split(row.active).length,2);require('postcss').parse(row.active).walkRules(rule=>assert.match(rule.selector,/^body\.v11-shell\.vc-design-v1/));}
 const {designStyle}=require('../../test-audit/fixtures/dv229-historical.cjs');assert.notEqual(designStyle(css),css);assert.throws(()=>designStyle(css.replace('contain-intrinsic-size:auto 180px','contain-intrinsic-size:auto 181px')),/Unexpected change/);
});
test('Chromium: readable clip heading and report grid', {timeout:60000},async()=>{
 const links=[...readIndexHtml(root).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^"]*"/g)].map(m=>m[1]);
 const styles=links.map(n=>read(STYLE_SOURCES[n]));
 const fixture='<body class="v11-shell vc-design-v1"><main id="v11-main"><section id="scout-video-hub" class="view vc183-ready" data-vc183-screen="clips"><div id="vc183-clips-heading" class="vc183-clips-heading"><div><span>Clips</span><h3>Clips Studio</h3><p>Editar</p></div></div></section><section id="v11-reports" class="view"><div class="v11-report-grid"><article class="v11-report-card featured"><h3>Informe</h3><p>Resumen</p><button>Generar PDF</button></article><article class="v11-report-card"><h3>CSV</h3><button>Descargar</button></article></div></section></main></body>';
 const browser=await launch();try{
 await browser.command('Emulation.setDeviceMetricsOverride',{width:390,height:800,deviceScaleFactor:1,mobile:false});
 await browser.evaluate(`(()=>{document.documentElement.innerHTML=${JSON.stringify('<head></head>'+fixture)};for(const css of ${JSON.stringify(styles)}){const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}const main=document.querySelector('#v11-main');main.style.setProperty('position','static','important');main.style.setProperty('margin','0','important');main.style.setProperty('width','100%','important');for(const v of main.querySelectorAll(':scope>.view'))v.style.setProperty('display','block','important');})()`);
 const result=await browser.evaluate(`(()=>{const q=s=>document.querySelector(s),c=s=>getComputedStyle(q(s));return {fg:c('#vc183-clips-heading h3').color,bg:c('#vc183-clips-heading').backgroundColor,columns:c('.v11-report-grid').gridTemplateColumns.split(' ').length,button:c('.v11-report-card button').minHeight};})()`);
 assert.equal(result.fg,'rgb(255, 255, 255)');assert.equal(result.bg,'rgb(20, 43, 70)');assert.equal(result.columns,1);assert.equal(result.button,'34px');
 }finally{browser.close();}
});

test('Chromium: shared active toolbar styles preserve visibility, selection, and compact scouting controls',{timeout:60000},async()=>{
 const controls=require('../../test-audit/fixtures/vc21201-design-foundation.json')[1].active;
 assert.equal(css.split(controls).length,2);
 require('postcss').parse(controls).walkDecls(d=>assert.notEqual(d.prop,'display'));
 const links=[...readIndexHtml(root).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^\"]*"/g)].map(m=>m[1]);
 const styles=links.map(n=>read(STYLE_SOURCES[n]));
 const video=read('legacy-src/workspaces/video/162-vc1830-video-workspaces.js.part');
 const reviewMarkup=video.match(/header\.innerHTML=`([^`]+)`;/)[1];
 const fixture=`<body class="v11-shell vc-design-v1 vc2171-unified vc222-native vc212-studio vc20241-workspace"><main id="v11-main"><section id="scout-analysis" class="view vc19310-active"><div class="vc19310-search-modes"><button class="is-current" id="active-code">Códigos</button><button id="stats-code">Estadísticas</button></div><div class="vc19310-filterrow vc19310-search-filters"><label>Código<input data-vc19310-search="code" value="*05A#"></label><label>Jugador<select id="test-player"><option>Todos</option><option selected>5</option></select></label><button data-vc19310-command="apply-search">Buscar</button><button data-vc19310-command="clear-search" disabled>Limpiar</button></div><div class="vc19310-presets"><select data-vc19310-preset><option>Guardadas</option></select><button>Guardar búsqueda</button><button>Eliminar guardada</button></div><div class="vc19310-wizard-host"><details data-vc1939-wizard><summary>Wizard</summary><div class="vc1939-actions"><button data-vc1939-wizard-apply>Aplicar máscara</button><button data-vc1939-wizard-reset>Vaciar</button></div></details></div></section><section id="scout-video-hub" class="view vc183-ready vc1845-ready" data-vc183-screen="revision"><div class="vc183-screen-heading">${reviewMarkup}</div><div class="vc183-code-toolbar"><button aria-pressed="true" id="follow-video">Seguir vídeo</button><button disabled id="locate-video">Ir a selección</button></div></section><section id="scout-match-mode" class="view"><div id="v800-shell" data-vc52-mode="video"><div id="v112-video-drawer" data-studio-native><div id="vc2171-toolbar"><div id="vc2171-sources"><button id="test-scout-open">Abrir</button><button id="vc217-dvw">Importar DVW</button></div><div id="vc2171-layouts"><select id="test-layout"><option>Scouting DV4</option></select><button data-layout="dv4" id="hidden-layout">Scouting DV4</button></div></div></div></div></section></main></body>`;
 const browser=await launch();
 try{
  await browser.command('Emulation.setDeviceMetricsOverride',{width:1150,height:800,deviceScaleFactor:1,mobile:false});
  await browser.evaluate(`(()=>{document.documentElement.innerHTML=${JSON.stringify('<head></head>'+fixture)};for(const css of ${JSON.stringify(styles)}){const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}const main=document.querySelector('#v11-main');main.style.setProperty('position','static','important');main.style.setProperty('margin','0','important');main.style.setProperty('width','100%','important');for(const v of main.querySelectorAll(':scope>.view'))v.style.setProperty('display','block','important');})()`);
  const result=await browser.evaluate(`(()=>{const q=s=>document.querySelector(s),c=s=>getComputedStyle(q(s));return {active:c('#active-code').backgroundColor,apply:c('[data-vc19310-command=apply-search]').backgroundColor,follow:c('#follow-video').backgroundColor,video:c('[data-vc183-action=go-clips]').backgroundColor,normal:c('#stats-code').backgroundColor,normalVideo:c('[data-vc183-action=file]').backgroundColor,disabled:c('#locate-video').cursor,scout:c('#test-scout-open').backgroundColor,scoutHeight:c('#test-scout-open').minHeight,hidden:c('#hidden-layout').display,closed:q('[data-vc1939-wizard]').open,value:q('#test-player').value,fieldHeight:c('#test-player').minHeight,normalHeight:c('#stats-code').minHeight};})()`);
  assert.equal(result.active,'rgb(36, 95, 183)');assert.equal(result.apply,result.active);assert.equal(result.follow,result.active);assert.equal(result.video,result.active);assert.equal(result.normal,'rgb(255, 255, 255)');assert.equal(result.normalVideo,result.normal);assert.equal(result.disabled,'not-allowed');assert.notEqual(result.scout,result.normal);assert.equal(result.scoutHeight,'28px');assert.equal(result.hidden,'none');assert.equal(result.closed,false);assert.equal(result.value,'5');assert.equal(result.fieldHeight,'34px');assert.equal(result.normalHeight,'34px');
  await browser.evaluate(`document.querySelector('#scout-video-hub').dataset.vc183Screen='capture'`);
  assert.equal(await browser.evaluate(`getComputedStyle(document.querySelector('.vc183-review-actions')).display`),'none');
  await browser.command('Emulation.setDeviceMetricsOverride',{width:390,height:800,deviceScaleFactor:1,mobile:false});
  const narrow=await browser.evaluate(`(()=>{const f=document.querySelector('.vc19310-search-filters'),p=document.querySelector('.vc19310-presets');return {client:f.clientWidth,scroll:f.scrollWidth,pClient:p.clientWidth,pScroll:p.scrollWidth,labels:[...f.querySelectorAll('label')].map(e=>e.getBoundingClientRect().width)};})()`);
  assert.ok(narrow.client>0&&narrow.scroll<=narrow.client+1&&narrow.pScroll<=narrow.pClient+1,JSON.stringify(narrow));assert.equal(narrow.labels[0],narrow.labels[1]);
 }finally{browser.close();}
});

test('Chromium: compact analysis tables preserve every cell, keep labels visible and isolate horizontal scrolling',{timeout:60000},async()=>{
 const links=[...readIndexHtml(root).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)\?[^\"]*"/g)].map(m=>m[1]);
 const styles=links.map(n=>read(STYLE_SOURCES[n]));
 const cols=['Jugador','N','Eval.','Sin eval.','#','+','!','-','/','=','Índice ref. %','# %'];
 const vals=['13','13','0','1','4','3','3','1','1','-7,7 %','7,7 %'];
 const row=`<tr><th><button data-original-action>Jugador de nombre muy largo · #23 · ID 1791190541753</button></th>${vals.map(v=>`<td>${v}</td>`).join('')}</tr>`;
 const fixture=`<body class="v11-shell vc-design-v1"><main id="v11-main"><section id="scout-analysis" class="view vc19310-active"><div id="vc19310-body"><div class="vc19310-panel"><div class="vc19310-scroll vc-ds-table-scroll" id="stats" style="width:100%;max-height:160px"><table class="vc-ds-table"><thead><tr>${cols.map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${row.repeat(12)}</tbody></table></div></div><div class="vc19318-table-scroll" id="sheet"><table class="vc19318-stats"><thead><tr><th>Grupo</th><th>N</th></tr></thead><tbody><tr><th><button>Grupo A</button></th><td>12</td></tr></tbody></table></div><div class="vc193161-table" id="distribution"><table><thead><tr><th>Zona</th><th>Uso</th></tr></thead><tbody><tr><th>Z4</th><td>100 %</td></tr></tbody></table></div></div></section><section id="v11-reports" class="view"><div class="vc19310-scroll"><table id="outside"><tbody><tr><td>Informe</td></tr></tbody></table></div></section></main></body>`;
 const browser=await launch();try{
  await browser.command('Emulation.setDeviceMetricsOverride',{width:1150,height:800,deviceScaleFactor:1,mobile:false});
  await browser.evaluate(`(()=>{document.documentElement.innerHTML=${JSON.stringify('<head></head>'+fixture)};for(const css of ${JSON.stringify(styles)}){const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}const main=document.querySelector('#v11-main');main.style.setProperty('position','static','important');main.style.setProperty('margin','0','important');main.style.setProperty('width','100%','important');for(const v of main.querySelectorAll(':scope>.view'))v.style.setProperty('display','block','important');})()`);
  const measure=()=>browser.evaluate(`(()=>{const q=s=>document.querySelector(s),c=s=>getComputedStyle(q(s)),s=q('#stats'),r=q('#stats tbody tr');return {width:s.clientWidth,scroll:s.scrollWidth,padding:c('#stats td').paddingTop,head:c('#stats thead th').position,label:c('#stats tbody th').position,wrap:c('#stats tbody th').whiteSpace,values:[...r.querySelectorAll('td')].map(e=>e.textContent),visible:[...r.cells].every(e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0),sheet:c('#sheet td').paddingTop,distribution:c('#distribution td').paddingTop,outside:c('#outside td').paddingTop};})()`);
  const desktop=await measure();assert.equal(desktop.padding,'4px');assert.equal(desktop.head,'sticky');assert.equal(desktop.label,'sticky');assert.equal(desktop.wrap,'normal');assert.deepEqual(desktop.values,vals);assert.ok(desktop.visible);assert.equal(desktop.sheet,'4px');assert.equal(desktop.distribution,'4px');
  await browser.command('Emulation.setDeviceMetricsOverride',{width:390,height:800,deviceScaleFactor:1,mobile:false});
  const narrow=await measure();assert.ok(narrow.width>0&&narrow.width<=390&&narrow.scroll>narrow.width,JSON.stringify(narrow));assert.deepEqual(narrow.values,vals);assert.ok(narrow.visible);
  const sticky=await browser.evaluate(`(()=>{const s=document.querySelector('#stats'),h=s.querySelector('thead th'),r=s.querySelector('tbody th');s.scrollLeft=s.scrollWidth;s.scrollTop=70;return {x:s.getBoundingClientRect().left,hx:h.getBoundingClientRect().left,rx:r.getBoundingClientRect().left,y:s.getBoundingClientRect().top,hy:h.getBoundingClientRect().top,scroll:s.scrollLeft};})()`);
  assert.ok(sticky.scroll>0&&Math.abs(sticky.x-sticky.hx)<=3&&Math.abs(sticky.x-sticky.rx)<=3&&Math.abs(sticky.y-sticky.hy)<=3,JSON.stringify(sticky));
  await browser.evaluate(`(()=>{const b=document.querySelector('[data-original-action]');b.addEventListener('click',()=>b.dataset.clicked='yes');b.click()})()`);assert.equal(await browser.evaluate(`document.querySelector('[data-original-action]').dataset.clicked`),'yes');
  await browser.command('Emulation.setEmulatedMedia',{media:'print'});const print=await measure();assert.notEqual(print.padding,'4px');assert.equal(print.outside,desktop.outside);
 }finally{browser.close();}
});
