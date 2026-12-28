const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
test('Tee sketch landing structure',()=>{for(const x of ['Landing Page','Entry Points','Latest dept updates','Email summary by dept','Clients','Related PIOs','Per build info','Build status board','Open decisions'])assert.ok(html.includes(x),x);});
