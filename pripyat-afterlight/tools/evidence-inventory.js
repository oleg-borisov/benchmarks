#!/usr/bin/env node
'use strict';
// Export safe-to-share OSM feature metadata for photo research. Never commit the
// raw OSM response (unrelated features, contributor metadata). No requests.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const [snapshot,out]=process.argv.slice(2);
if(!snapshot||!out)throw Error('Usage: node tools/evidence-inventory.js osm-map.json inventory.tsv');
const audit=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'coverage.js')],{encoding:'utf8'}));
const unresolved=new Set(['unclassified','seriesReferenceOnly','outlineModel','studyModel'].flatMap(k=>audit.provenance[k]||[]));
const category=Object.fromEntries(Object.entries(audit.provenance).flatMap(([k,ids])=>ids.map(id=>[id,k])));
const osm=JSON.parse(fs.readFileSync(snapshot,'utf8'));
global.window=global;require('../pripyat-map');
const obj=new Map(osm.elements.filter(e=>e.type!=='node').map(e=>[e.type[0]+e.id,e.tags||{}]));
const meta=['osm','tier','map_type','name_uk','name_ru','street','number','function_tag','levels','area_m2','x_m','z_m','footprint'];
const rows=window.PRIPYAT_MAP.buildings.filter(b=>unresolved.has(b.id)).map(b=>{
 const t=obj.get(b.id)||{};
 let area=0,cx=0,cz=0;
 for(const ring of [b.points,...b.holes||[]]){
   for(let i=0;i<ring.length;i++){
     const [a,c]=ring[i],[p,q]=ring[(i+1)%ring.length],k=a*q-p*c;
     area+=k;cx+=(a+p)*k;cz+=(c+q)*k;
   }
 }
 if(!Number.isFinite(area)||Math.abs(area)<1e-8)throw Error('Invalid area: '+b.id);
 const use=['amenity','leisure','tourism','shop','was:shop','historic']
   .filter(key=>t[key]).map(key=>key+'='+t[key]).join('; ');
 return [b.id,category[b.id],b.type,t['name:uk']||t.name,t['name:ru']||b.name,
   t['addr:street'],t['addr:housenumber'],use,b.levels,Math.round(Math.abs(area)/2),
   Math.round(cx/(3*area)),Math.round(cz/(3*area)),
   'https://www.openstreetmap.org/'+(b.id.startsWith('r')?'relation':'way')+'/'+b.id.slice(1)];
});
rows.sort((a,b)=>Number(!a[5])-Number(!b[5])||(a[5]&&b[5]?a[5].localeCompare(b[5],'uk')||String(a[6]||'').localeCompare(String(b[6]||''),'uk',{numeric:true}):b[9]-a[9]));
const cell=v=>{
 const s=String(v??'').replace(/[\r\n\t]/g,' ');
 return typeof v==='string'&&/^\s*[=+@-]/.test(s)?"'"+s:s;
};
const s=[meta,...rows].map(row=>row.map(cell).join('\t')).join('\n');
fs.writeFileSync(out,'# © OpenStreetMap contributors; ODbL 1.0; https://www.openstreetmap.org/copyright\n'
 +'# Mapped feature tags, not independent historical identification. Centre and area are polygon-derived, not survey.\n'+s+'\n');
console.log(rows.length+' unresolved or partly sourced footprints; '+rows.filter(r=>r[3]||r[4]).length+' with a mapped name');
