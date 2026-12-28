const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
test('operator landing organization',()=>{for(const x of ['Landing Page','TAIG ITS','TAIG2K','Mitchel $70'])assert.ok(html.includes(x),x);});
