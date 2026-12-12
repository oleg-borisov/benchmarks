#!/usr/bin/env node
'use strict';
// Embed only documented site IDs from the audited source register.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),file=path.join(root,'evidence-data.js');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'model-coverage.json'),'utf8'));
const ids=manifest.models.map(b=>b.osm).sort();
const out='// Generated from model-coverage.json by tools/evidence-data.js.\nwindow.DOCUMENTED_SITES='+JSON.stringify(ids)+';\n';
if(process.argv.includes('--check')){
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==out) throw Error('Run node tools/evidence-data.js to refresh map evidence');
}else fs.writeFileSync(file,out);
