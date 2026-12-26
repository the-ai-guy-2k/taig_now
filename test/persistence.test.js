const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
async function waitHealth(base){for(let i=0;i<50;i++){try{const r=await fetch(base+'/health');if(r.ok)return await r.json();}catch{}await new Promise(r=>setTimeout(r,100));}throw new Error('no health');}
test('SQLite persistence survives restart', async () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'taig-now-db-'));const dbPath=path.join(dir,'test.sqlite');const port=4199;const base=`http://127.0.0.1:${port}`;
  const start=()=>spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'..'),env:{...process.env,PORT:String(port),TAIG_NOW_DB:dbPath},stdio:'ignore'});
  let proc=start();await waitHealth(base);
  const login=async(email,password)=>(await (await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})})).json()).token;
  const sales=await login('sales@taig.local','sales-demo-only');const tee=await login('tee@taig.local','tee-demo-only');
  const created=await (await fetch(base+'/api/requests',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+sales},body:JSON.stringify({business:'TAIG ITS',title:'Persistence proof',recipient:'internal-record',subject:'Persist',body:'Survive restart'})})).json();
  await fetch(`${base}/api/requests/${created.request.id}/decide`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tee},body:JSON.stringify({decision:'approve'})});
  proc.kill();await new Promise(r=>proc.on('exit',r));
  proc=start();const health=await waitHealth(base);assert.equal(health.persistence,'sqlite');
  const tee2=await login('tee@taig.local','tee-demo-only');
  const rows=await (await fetch(base+'/api/requests?q=Persistence%20proof',{headers:{Authorization:'Bearer '+tee2}})).json();
  assert.equal(rows.requests[0].status,'approved');assert.ok(rows.requests[0].nextAction);
  proc.kill();await new Promise(r=>proc.on('exit',r));fs.rmSync(dir,{recursive:true,force:true});
});
