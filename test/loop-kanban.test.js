const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');const js=fs.readFileSync(path.join(__dirname,'..','public','app.js'),'utf8');
test('loop kanban option1',()=>{for(const x of ['Loop Board','Close to closing','Untouched','Touched','stale'])assert.ok(html.includes(x)||js.includes(x),x);
 for(const x of ['Clerge reply','Mo site link','Musty presentation','Tee confirm'])assert.ok(js.includes(x),x);});
