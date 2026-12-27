const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
test('operator command organization',()=>{for(const x of ['Operator Command','TAIG Promo','AISP Comms','OG · TimBA · Tim','GVCA → ACI → ACR','Close to closing first','Mitchel $70'])assert.ok(html.includes(x),x);});
