/* Shared map and CLI classifier: grade the source, not the appearance. */
(() => {
 'use strict';
 const sites=new Set(window.DOCUMENTED_SITES);
 window.siteEvidence=(b)=>{
  if(sites.has(b.id))return 'documentedLandmark';
  const p=window.residentialProfile(b);
  if(p)return ['series','study','outline'].includes(p.evidence)?p.evidence+'Model':p.evidence;
  return window.RESIDENTIAL_MATCHES[b.id]?'seriesReferenceOnly':'unclassified';
 };
})();
