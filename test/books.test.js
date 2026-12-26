const test = require('node:test');
const assert = require('node:assert/strict');
const { server } = require('../server');

let base;
test.before(async () => {
  if (!server.listening) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => { if (server.listening) server.close(); });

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

test('module registry lists core, TAIG Books, scheduler stub, planned modules', async () => {
  const tee = await login('tee@taig.local', 'tee-demo-only');
  const res = await call('/api/modules', { token: tee });
  assert.equal(res.status, 200);
  const byId = Object.fromEntries(res.data.modules.map(m => [m.id, m]));
  assert.equal(byId['core-approvals'].status, 'mvp-core');
  assert.equal(byId['core-approvals'].version, '1.0');
  assert.equal(byId['taig-books'].version, '1.1');
  assert.equal(byId['taig-books'].status, 'later-version-prototype');
  assert.equal(byId['scheduler'].version, '1.2');
  assert.equal(byId['crm'].version, '1.3');
  assert.equal(byId.scheduler.status, 'planned-stub');
  for (const id of ['crm', 'inventory-parts', 'documents-esign', 'marketing-follow-up']) assert.equal(byId[id].status, 'planned');
  const scheduler = await call('/api/modules/scheduler/summary', { token: tee });
  assert.equal(scheduler.data.scheduler.status, 'planned-stub');
  assert.ok(scheduler.data.scheduler.planned.length >= 1);
});

test('TAIG Books summary math: who owes, overdue, upcoming, profit per job', async () => {
  const tee = await login('tee@taig.local', 'tee-demo-only');
  await call('/api/seed', { token: tee, method: 'POST', body: {} });
  const { data } = await call('/api/modules/taig-books/summary', { token: tee });
  const s = data.summary;
  assert.equal(s.demo, true);
  assert.equal(s.receivablesCents, 170000);
  assert.equal(s.overdueCents, 50000);
  assert.equal(s.invoicedCents, 235000);
  assert.equal(s.collectedCents, 65000);
  assert.equal(s.expenseCents, 29400);
  assert.equal(s.upcomingBillsCents, 25400);
  assert.deepEqual(s.whoOwes.map(x => [x.customerName, x.balanceCents, x.overdue]), [
    ['Demo Body Shop', 50000, true],
    ['Demo Lawn Co', 120000, false]
  ]);
  assert.equal(s.upcomingBills[0].vendor, 'Demo Hosting');
  const cards = s.profitPerJob.find(j => j.jobId === 'job-demo-cards');
  assert.equal(cards.billedProfitCents, 52000);
  assert.equal(cards.cashProfitCents, 2000);
  assert.equal(cards.balanceCents, 50000);
});

test('TAIG Books create customer job invoice payment expense flow and role guard', async () => {
  const tee = await login('tee@taig.local', 'tee-demo-only');
  const sales = await login('sales@taig.local', 'sales-demo-only');
  await call('/api/seed', { token: tee, method: 'POST', body: {} });

  const limited = await call('/api/modules/taig-books/summary', { token: sales });
  assert.equal(limited.data.summary.limited, true);
  assert.equal(limited.data.summary.whoOwes, undefined);
  assert.equal((await call('/api/modules/taig-books/invoices', { token: sales })).status, 403);
  assert.equal((await call('/api/modules/taig-books/customers', { token: sales, method: 'POST', body: { name: 'Nope' } })).status, 403);

  const customer = await call('/api/modules/taig-books/customers', { token: tee, method: 'POST', body: { name: 'Demo New Customer', email: 'new@demo.example' } });
  assert.equal(customer.status, 201);
  const job = await call('/api/modules/taig-books/jobs', { token: tee, method: 'POST', body: { customerId: customer.data.customer.id, title: 'Demo new job' } });
  assert.equal(job.status, 201);
  const invoice = await call('/api/modules/taig-books/invoices', { token: tee, method: 'POST', body: {
    customerId: customer.data.customer.id, jobId: job.data.job.id, amount: 300, dueAt: '2027-01-15'
  }});
  assert.equal(invoice.status, 201);
  assert.equal(invoice.data.invoice.amountCents, 30000);
  const payment = await call('/api/modules/taig-books/payments', { token: tee, method: 'POST', body: { invoiceId: invoice.data.invoice.id, amount: 125 } });
  assert.equal(payment.status, 201);
  assert.equal(payment.data.invoice.balanceCents, 17500);
  assert.equal(payment.data.invoice.status, 'partial');
  const expense = await call('/api/modules/taig-books/expenses', { token: tee, method: 'POST', body: { jobId: job.data.job.id, vendor: 'Demo Parts', amount: 40 } });
  assert.equal(expense.status, 201);
  assert.ok(expense.data.expense.receiptId);
  const summary = (await call('/api/modules/taig-books/summary', { token: tee })).data.summary;
  const profit = summary.profitPerJob.find(j => j.jobId === job.data.job.id);
  assert.equal(profit.billedProfitCents, 26000);
  assert.equal(profit.cashProfitCents, 8500);
  const audit = await call('/api/audit', { token: tee });
  assert.ok(audit.data.audit.some(a => a.action === 'books.payment.created'));
});
