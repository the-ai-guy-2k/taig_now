const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
test('sketch only structure',()=>{for(const x of ['Landing Page','TAIG ITS','TAIG2K','Latest dept updates','Build status board'])assert.ok(html.includes(x),x);
 for(const x of ['Operator Command','Approvals waiting','Mitchel $70','TAIG Promo','The Hive','Some of ServiceNow'])assert.ok(!html.includes(x),x);});
