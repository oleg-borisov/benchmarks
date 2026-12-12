#!/usr/bin/env node
'use strict';
// Counts what model evidence exists, not what appears realistic on one frame.
global.window=global;
require('../pripyat-map.js');
require('../project-matches.js');
require('../survey-homes.js');
const fs=require('node:fs');
const path=require('node:path');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'..','model-coverage.json'),'utf8'));
const individual=new Map(), render=window.PRIPYAT_MAP.buildings, entries=new Map(render.map(b=>[b.id,b]));
for(const b of manifest.models){
 if(!entries.has(b.osm))throw new Error('Unmatched footprint '+b.osm);
 if(individual.has(b.osm))throw new Error('Duplicate model key '+b.osm);
 if(!b.source.length||!b.unknown.length) throw new Error('Missing evidence or uncertainty: '+b.osm);
 individual.set(b.osm,b);
}
const cross=window.RESIDENTIAL_MATCHES,byType={},provenance={};
for(const b of render){
 let bucket=byType[b.type]||={count:0,documentedLandmark:0,photo:0,diagram:0,pair:0,seriesModel:0,seriesReferenceOnly:0,unclassified:0};
 bucket.count++;
 const p=window.residentialProfile(b);
 const category=individual.has(b.id)?'documentedLandmark':p?(p.evidence==='series'?'seriesModel':p.evidence):cross[b.id]?'seriesReferenceOnly':'unclassified';
 bucket[category]++;
 (provenance[category]||=[]).push(b.id);
}
const totals=Object.values(byType).reduce((a,b)=>{for(const k of Object.keys(b))a[k]=(a[k]||0)+b[k];return a;},{});
console.log(JSON.stringify({footprints:totals,byType,provenance,landmarksNotCountedAsBuildingFootprints:manifest.otherObjects},null,2));
