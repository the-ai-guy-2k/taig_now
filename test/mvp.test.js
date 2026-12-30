const test = require('node:test');
const assert = require('node:assert/strict');
const { server } = require('../server');

let base;
test.before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

async function call(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: res.status, data: await res.json() };
}
async function login(email, password) {
  const res = await call('/api/login', { method: 'POST', body: { email, password } });
  assert.equal(res.status, 200);
  return res.data.token;
}

test('MVP salesperson email approval end to end', async () => {
  assert.equal((await call('/health')).data.ok, true);
  const sales = await login('sales@taig.local', 'sales-demo-only');
  const tee = await login('tee@taig.local', 'tee-demo-only');
  const exactBody = 'Hi Mitchel,\n\nYour card proof is ready. Reply YES and we print.\n\nThanks,\nSales';
  const created = await call('/api/requests', { token: sales, method: 'POST', body: {
    business: 'TAIG ITS', title: 'Approve Mitchel follow-up', recipient: 'mitchel@example.com',
    subject: 'Your card proof', body: exactBody
  }});
  assert.equal(created.status, 201);
  const id = created.data.request.id;
  const detail = await call(`/api/requests/${id}`, { token: tee });
  assert.equal(detail.data.request.body, exactBody);

  const ownApproval = await call(`/api/requests/${id}/decide`, { token: sales, method: 'POST', body: { decision: 'approve' } });
  assert.equal(ownApproval.status, 403);

  const approved = await call(`/api/requests/${id}/decide`, { token: tee, method: 'POST', body: { decision: 'approve', note: 'Send it' } });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.request.status, 'approved');
  assert.match(approved.data.decision.stamp, /APPROVED by Tee/);
  assert.match(approved.data.nextAction.title, /Await payment \/ print order next week; swap real WhatsApp QR before print/);

  const decision = await call(`/api/requests/${id}/decision`, { token: sales });
  assert.equal(decision.data.status, 'approved');
  assert.equal(decision.data.decision.actorName, 'Tee');

  const notes = await call('/api/notifications', { token: sales });
  assert.ok(notes.data.notifications.some(n => n.requestId === id));
  const audit = await call('/api/audit', { token: tee });
  assert.ok(audit.data.audit.some(a => a.action === 'request.created' && a.requestId === id));
  assert.ok(audit.data.audit.some(a => a.action === 'request.approved' && a.requestId === id));
  const archive = await call('/api/requests?q=Mitchel', { token: tee });
  assert.ok(archive.data.requests.some(r => r.id === id && r.status === 'approved'));
});

test('reject and request changes decisions return through API', async () => {
  const sales = await login('sales@taig.local', 'sales-demo-only');
  const tee = await login('tee@taig.local', 'tee-demo-only');
  for (const [decision, status] of [['reject', 'rejected'], ['request_changes', 'changes_requested']]) {
    const created = await call('/api/requests', { token: sales, method: 'POST', body: {
      business: 'TAIG2K', title: `Decision ${decision}`, recipient: 'a@example.com', subject: 'Test', body: 'Exact body'
    }});
    const id = created.data.request.id;
    const decided = await call(`/api/requests/${id}/decide`, { token: tee, method: 'POST', body: { decision } });
    assert.equal(decided.data.request.status, status);
    assert.equal((await call(`/api/requests/${id}/decision`, { token: sales })).data.status, status);
  }
});
