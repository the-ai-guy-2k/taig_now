const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
test('auto update no approval',()=>{const js=fs.readFileSync(path.join(__dirname,'..','public','app.js'),'utf8');assert.ok(js.includes('setInterval'));assert.ok(js.includes('no approval'));});
