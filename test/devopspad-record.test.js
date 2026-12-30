const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
test('DevOpsPad ServiceNow build record',()=>{for(const x of ['DevOpsPad','PARTIAL','Governance','22 / 22','28/28','Version 1.2','7 types','watcher queue','TimBA','Related Lists','Blockers'])assert.ok(html.includes(x),x);});
