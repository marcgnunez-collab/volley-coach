
if(new URLSearchParams(location.search).get('vc_perf')==='1'){
  const probe=document.createElement('script');
  probe.id='vc16022-performance-probe';
  probe.src='./103-vc16022-diagnostico-rendimiento.js?v=16.0.2.2';
  probe.onerror=()=>console.warn('Diagnóstico no disponible: comprueba 103-vc16022-diagnostico-rendimiento.js');
  document.body.appendChild(probe);
}
