process.env.TAIG_NOW_SYNC_KEYS='test-sync-key';
const test=require('node:test');const assert=require('node:assert/strict');const {server}=require('../server');let base;
test.before(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}`;});test.after(()=>server.close());
test('sync API auth denied and allowed read-only',async()=>{
 assert.equal((await fetch(base+'/api/sync/status')).status,401);
 const ok=await fetch(base+'/api/sync/status',{headers:{'x-api-key':'test-sync-key'}});assert.equal(ok.status,200);assert.equal((await ok.json()).readOnly,true);
 assert.equal((await fetch(base+'/api/sync/status',{method:'POST',headers:{'x-api-key':'test-sync-key'}})).status,405);
 const clients=await (await fetch(base+'/api/sync/clients',{headers:{'x-api-key':'test-sync-key'}})).json();assert.ok('receivablesCents' in clients);
});
