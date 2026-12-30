const test=require('node:test');const assert=require('node:assert/strict');const {server}=require('../server');let base;
test.before(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}`;});test.after(()=>server.close());
async function call(p,{token,method='GET',body}={}){const r=await fetch(base+p,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});return{status:r.status,data:await r.json()};}
test('calendar import dedupe and candidate second gate',async()=>{const tee=(await call('/api/login',{method:'POST',body:{email:'tee@taig.local',password:'tee-demo-only'}})).data.token;
 const ev={title:'VA appointment',start:'2026-12-28T14:00:00-05:00',source:'outlook',sourceId:'outlook:va-dec28'};
 assert.equal((await call('/api/calendar/import',{token:tee,method:'POST',body:{events:[ev,ev,{title:'Maybe call',start:'2027-01-03',allDay:true,source:'text',status:'candidate',sourceId:'text:maybe'}]}})).data.added,2);
 const rows=(await call('/api/calendar',{token:tee})).data;assert.equal(rows.counts.total,2);assert.equal(rows.counts.candidate,1);
 const cand=rows.events.find(e=>e.status==='candidate');const decided=await call(`/api/calendar/${cand.id}/decide`,{token:tee,method:'POST',body:{decision:'approve'}});assert.equal(decided.data.event.status,'trusted');});
