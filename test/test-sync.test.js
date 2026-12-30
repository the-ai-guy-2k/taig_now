const test=require('node:test');const assert=require('node:assert/strict');const {server}=require('../server');let base;
test.before(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}`;});test.after(()=>server.close());
test('public test-sync sanitized labeled',async()=>{const d=await (await fetch(base+'/api/test-sync/status')).json();assert.equal(d.secured,false);assert.match(d.warning,/TEST UNSECURED/);
 const a=await (await fetch(base+'/api/test-sync/approvals')).json();assert.ok(!JSON.stringify(a).includes('body'));assert.equal((await fetch(base+'/api/test-sync/status',{method:'POST'})).status,405);});
