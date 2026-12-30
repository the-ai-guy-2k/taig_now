const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { modules } = require('./modules/registry');
const { seedBooks, enrichInvoices, profitPerJob, booksSummary } = require('./modules/taig-books');

const PORT = Number(process.env.PORT || 4177);
const PUBLIC = path.join(__dirname, 'public');
const DB_PATH = process.env.TAIG_NOW_DB || path.join(__dirname, 'data', 'taig-now.sqlite');

function hashPassword(password, salt) {
  return crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
}
function user(id, name, email, role, password) {
  const salt = `demo-${id}`;
  return { id, name, email, role, salt, passwordHash: hashPassword(password, salt) };
}
function seedStore() {
  const now = new Date().toISOString();
  return {
    users: [
      user('tee', 'Tee', 'tee@taig.local', 'approver', 'tee-demo-only'),
      user('sales', 'Test Salesperson', 'sales@taig.local', 'requester', 'sales-demo-only')
    ],
    requests: [{
      id: 'req-seed-1', business: 'TAIG ITS', type: 'email-approval',
      title: 'Approve follow-up email', recipient: 'client@example.com',
      subject: 'Following up on your front desk',
      body: 'Hi there,\n\nFollowing up on the front-desk pilot we discussed. I can show you the request and approval flow this week.\n\nThanks,\nTest Salesperson',
      requesterId: 'sales', status: 'pending', version: 1,
      createdAt: now, updatedAt: now, decision: null
    }],
    notifications: [], calendar: [],
    books: seedBooks(),
    audit: [{ id: 'audit-seed', at: now, actorId: 'system', action: 'seed.created', requestId: 'req-seed-1', detail: 'API-seeded staging data created' }],
    sessions: new Map()
  };
}
if (DB_PATH !== ':memory:') fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec('CREATE TABLE IF NOT EXISTS kv_store (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)');
function persistStore() {
  const { sessions, ...durable } = store;
  db.prepare('INSERT INTO kv_store(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at')
    .run('store', JSON.stringify(durable), new Date().toISOString());
}
function loadStore() {
  const row = db.prepare('SELECT value FROM kv_store WHERE key=?').get('store');
  if (row) { const parsed = JSON.parse(row.value); parsed.sessions = new Map(); parsed.calendar = parsed.calendar || []; return parsed; }
  const seeded = seedStore(); seeded.sessions = new Map();
  const { sessions, ...durable } = seeded;
  db.prepare('INSERT INTO kv_store(key,value,updated_at) VALUES(?,?,?)').run('store', JSON.stringify(durable), new Date().toISOString());
  return seeded;
}
let store = loadStore();

function publicUser(u) { return { id: u.id, name: u.name, email: u.email, role: u.role }; }
function send(res, status, body, type = 'application/json') {
  const data = type === 'application/json' ? JSON.stringify(body) : body;
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(data);
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 1_000_000) req.destroy(); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function auth(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const userId = store.sessions.get(token);
  return store.users.find(u => u.id === userId) || null;
}
function audit(actorId, action, requestId, detail) {
  store.audit.unshift({ id: `audit-${crypto.randomUUID()}`, at: new Date().toISOString(), actorId, action, requestId, detail }); persistStore();
}
function notify(userId, requestId, message) {
  store.notifications.unshift({ id: `note-${crypto.randomUUID()}`, at: new Date().toISOString(), userId, requestId, message, read: false }); persistStore();
}
function canSee(user, request) { return user.role === 'approver' || request.requesterId === user.id; }


function requireApprover(current, res) {
  if (current.role !== 'approver') { send(res, 403, { error: 'Approver only for TAIG Books financial records' }); return false; }
  return true;
}
function cents(body) {
  const value = body.amountCents !== undefined ? Number(body.amountCents) : Math.round(Number(body.amount || 0) * 100);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}
async function handleBooks(req, res, url, current) {
  const base = '/api/modules/taig-books';
  const books = store.books;
  if (url.pathname === `${base}/summary` && req.method === 'GET') {
    const summary = booksSummary(books);
    if (current.role !== 'approver') {
      return send(res, 200, { summary: { demo: true, limited: true, counts: summary.counts,
        receivablesCents: summary.receivablesCents, upcomingBillsCents: summary.upcomingBillsCents } });
    }
    return send(res, 200, { summary });
  }
  if (url.pathname === `${base}/profit-per-job` && req.method === 'GET') {
    if (!requireApprover(current, res)) return;
    return send(res, 200, { profitPerJob: profitPerJob(books) });
  }
  if (url.pathname === `${base}/upcoming` && req.method === 'GET') {
    if (!requireApprover(current, res)) return;
    const summary = booksSummary(books);
    return send(res, 200, { whoOwes: summary.whoOwes, upcomingBills: summary.upcomingBills });
  }
  const collections = {
    customers: () => books.customers,
    jobs: () => books.jobs,
    estimates: () => books.estimates,
    invoices: () => enrichInvoices(books),
    payments: () => books.payments,
    expenses: () => books.expenses,
    receipts: () => books.receipts,
    bills: () => books.bills
  };
  const name = url.pathname.slice(base.length + 1);
  if (collections[name] && req.method === 'GET') {
    if (!requireApprover(current, res)) return;
    return send(res, 200, { [name]: collections[name]() });
  }
  if (['customers','jobs','invoices','payments','expenses'].includes(name) && req.method === 'POST') {
    if (!requireApprover(current, res)) return;
    const body = await readJson(req);
    const now = new Date().toISOString().slice(0, 10);
    let row;
    if (name === 'customers') {
      if (!String(body.name || '').trim()) return send(res, 400, { error: 'Missing: name' });
      row = { id: `cust-${crypto.randomUUID()}`, name: String(body.name), business: String(body.business || 'TAIG ITS'),
        email: String(body.email || ''), phone: String(body.phone || '') };
    } else if (name === 'jobs') {
      if (!body.customerId || !String(body.title || '').trim()) return send(res, 400, { error: 'Missing: customerId, title' });
      if (!books.customers.some(c => c.id === body.customerId)) return send(res, 400, { error: 'Unknown customerId' });
      row = { id: `job-${crypto.randomUUID()}`, customerId: body.customerId, title: String(body.title),
        status: String(body.status || 'scheduled'), business: String(body.business || 'TAIG ITS') };
    } else if (name === 'invoices') {
      const amountCents = cents(body);
      if (!body.customerId || !body.jobId || !amountCents) return send(res, 400, { error: 'Missing: customerId, jobId, amount' });
      row = { id: `inv-${crypto.randomUUID()}`, number: String(body.number || `DEMO-${1000 + books.invoices.length + 1}`),
        customerId: body.customerId, jobId: body.jobId, amountCents, status: 'open',
        issuedAt: String(body.issuedAt || now), dueAt: String(body.dueAt || now) };
    } else if (name === 'payments') {
      const amountCents = cents(body);
      const invoice = books.invoices.find(i => i.id === body.invoiceId);
      if (!invoice || !amountCents) return send(res, 400, { error: 'Missing: invoiceId, amount' });
      row = { id: `pay-${crypto.randomUUID()}`, invoiceId: invoice.id, customerId: invoice.customerId, jobId: invoice.jobId,
        amountCents, method: String(body.method || 'demo'), receivedAt: String(body.receivedAt || now) };
      books.payments.unshift(row);
      const enriched = enrichInvoices(books).find(i => i.id === invoice.id);
      invoice.status = enriched.balanceCents === 0 ? 'paid' : 'partial';
      enriched.status = invoice.status;
      audit(current.id, 'books.payment.created', invoice.id, `${current.name} recorded payment for ${invoice.number}`);
      return send(res, 201, { payment: row, invoice: enriched });
    } else if (name === 'expenses') {
      const amountCents = cents(body);
      if (!body.jobId || !String(body.vendor || '').trim() || !amountCents) return send(res, 400, { error: 'Missing: jobId, vendor, amount' });
      const receiptId = `rcpt-${crypto.randomUUID()}`;
      row = { id: `exp-${crypto.randomUUID()}`, jobId: body.jobId, vendor: String(body.vendor),
        category: String(body.category || 'general'), amountCents, spentAt: String(body.spentAt || now), receiptId };
      books.receipts.unshift({ id: receiptId, expenseId: row.id, label: String(body.receiptLabel || `${row.vendor} receipt`), storedAt: now });
    }
    books[name].unshift(row);
    audit(current.id, `books.${name.slice(0, -1)}.created`, row.id, `${current.name} created TAIG Books ${name.slice(0, -1)} ${row.name || row.title || row.number || row.vendor || row.id}`);
    return send(res, 201, { [name.slice(0, -1)]: row });
  }
  return send(res, 404, { error: 'TAIG Books route not found' });
}

async function handleApi(req, res, url) {
  if (url.pathname === '/health') return send(res, 200, { ok: true, service: 'taig-now', version: '0.1.0', persistence: 'sqlite', db: path.basename(DB_PATH) });
  if (url.pathname === '/api/login' && req.method === 'POST') {
    const body = await readJson(req);
    const found = store.users.find(u => u.email === String(body.email || '').toLowerCase());
    if (!found || found.passwordHash !== hashPassword(String(body.password || ''), found.salt)) {
      return send(res, 401, { error: 'Invalid email or password' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    store.sessions.set(token, found.id);
    audit(found.id, 'auth.login', null, `${found.name} signed in`);
    return send(res, 200, { token, user: publicUser(found) });
  }

  if (url.pathname.startsWith('/api/test-sync/')) {
    if (req.method !== 'GET') return send(res, 405, { error:'TEST UNSECURED read-only. Secure later gate required for writes.' });
    const label={test:true,secured:false,warning:'TEST UNSECURED - sanitized summaries only, secure later before real use',at:new Date().toISOString()};
    const pending=store.requests.filter(r=>r.status==='pending');const cal=store.calendar||[];
    const payloads={
      '/api/test-sync/status':{...label,ok:true,service:'taig-now',persistence:'sqlite',readOnly:true},
      '/api/test-sync/departments':{...label,departments:['TAIG ITS','TAIG2K','TAIG Promo','The Hive']},
      '/api/test-sync/approvals':{...label,pending:pending.length,byBusiness:Object.fromEntries(['TAIG ITS','TAIG2K','TAIG Promo','The Hive'].map(b=>[b,pending.filter(r=>r.business===b).length]))},
      '/api/test-sync/calendar':{...label,trusted:cal.filter(e=>e.status==='trusted').length,candidate:cal.filter(e=>e.status==='candidate').length},
      '/api/test-sync/governance':{...label,flow:'GVCA -> ACI -> ACR',actors:['OG','TimBA','Tim'],authority:'Tee final'},
      '/api/test-sync/loops':{...label,pendingApprovals:pending.length,calendarCandidates:cal.filter(e=>e.status==='candidate').length,note:'close-to-closing first'},
      '/api/test-sync/evidence':{...label,auditCount:store.audit.length,recentActions:store.audit.slice(0,10).map(a=>a.action)}
    };
    if(payloads[url.pathname])return send(res,200,payloads[url.pathname]);
    return send(res,404,{...label,error:'test-sync endpoint not found',endpoints:Object.keys(payloads)});
  }
  if (url.pathname.startsWith('/api/sync/')) {
    if (req.method !== 'GET') return send(res, 405, { error: 'Sync API is read-only. Writes require Tee approval gate.' });
    const keys = String(process.env.TAIG_NOW_SYNC_KEYS || '').split(',').map(x=>x.trim()).filter(Boolean);
    const presented = String(req.headers['x-api-key'] || '').trim();
    const ok = keys.length && presented && keys.some(k => k.length===presented.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(presented)));
    if (!ok) return send(res, 401, { error: 'Valid scoped sync API key required' });
    const bs = booksSummary(store.books);
    const pending = store.requests.filter(r=>r.status==='pending');
    const cal = store.calendar || [];
    const payloads = {
      '/api/sync/status': { ok:true, service:'taig-now', version:'0.1.0', persistence:'sqlite', readOnly:true, operator:'Tee', at:new Date().toISOString() },
      '/api/sync/departments': { departments:['TAIG ITS','TAIG2K','TAIG Promo','The Hive'].map(name=>({name, pendingApprovals:pending.filter(r=>r.business===name).length})) },
      '/api/sync/approvals': { pending:pending.length, items:pending.map(r=>({id:r.id,title:r.title,business:r.business,status:r.status,version:r.version})) },
      '/api/sync/aisp': { actors:['OG','TimBA','Tim'], note:'ACI/ACR activity summary; dedicated tables PARTIAL', recentAudit:store.audit.slice(0,20).map(a=>({at:a.at,action:a.action,detail:a.detail})) },
      '/api/sync/governance': { reference:'NEBULA-GOVERNANCE-BUILD-REFERENCE', flow:'GVCA -> ACI -> ACR', evidence:'PASS/PARTIAL honest', authority:'Tee final; no write/send/spend/deploy via sync API' },
      '/api/sync/clients': { receivablesCents:bs.receivablesCents, whoOwes:bs.whoOwes.map(x=>({customerName:x.customerName,balanceCents:x.balanceCents,invoiceNumber:x.invoiceNumber,dueAt:x.dueAt})) },
      '/api/sync/calendar': { trusted:cal.filter(e=>e.status==='trusted').length, candidate:cal.filter(e=>e.status==='candidate').length, upcoming:cal.filter(e=>e.status!=='rejected').slice(0,20).map(e=>({title:e.title,start:e.start,status:e.status,source:e.source})) },
      '/api/sync/subscriptions': { expenses:store.books.expenses.filter(e=>String(e.category).includes('subscription')).map(e=>({vendor:e.vendor,amountCents:e.amountCents,category:e.category})) },
      '/api/sync/loops': { note:'Close-to-closing first; dedicated loop table PARTIAL', pendingApprovals:pending.length, calendarCandidates:cal.filter(e=>e.status==='candidate').length },
      '/api/sync/evidence': { audit:store.audit.slice(0,30).map(a=>({at:a.at,action:a.action,detail:a.detail})) }
    };
    if (payloads[url.pathname]) return send(res, 200, payloads[url.pathname]);
    return send(res, 404, { error:'Sync endpoint not found', endpoints:Object.keys(payloads) });
  }
  const current = auth(req);
  if (!current) return send(res, 401, { error: 'Sign in required' });

  if (url.pathname === '/api/me') return send(res, 200, { user: publicUser(current) });
  if (url.pathname === '/api/modules' && req.method === 'GET') return send(res, 200, { modules });
  if (url.pathname === '/api/modules/scheduler/summary' && req.method === 'GET') {
    return send(res, 200, { scheduler: { status: 'planned-stub', demo: true,
      planned: store.books.jobs.filter(j => j.status !== 'completed').map(j => ({ jobId: j.id, title: j.title, status: j.status })),
      note: 'Scheduler module stub: job holds and reminders arrive after TAIG Books MVP.' } });
  }
  if (url.pathname.startsWith('/api/modules/taig-books/')) return await handleBooks(req, res, url, current);
  if (url.pathname === '/api/seed' && req.method === 'POST') {
    if (current.role !== 'approver') return send(res, 403, { error: 'Approver only' });
    const sessions = store.sessions;
    store = seedStore(); store.sessions = sessions;
    audit(current.id, 'seed.reset', null, 'Staging seed reset through API');
    return send(res, 200, { ok: true, seeded: true });
  }
  if (url.pathname === '/api/requests' && req.method === 'GET') {
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const status = url.searchParams.get('status') || '';
    const rows = store.requests.filter(r => canSee(current, r))
      .filter(r => !status || r.status === status)
      .filter(r => !q || JSON.stringify(r).toLowerCase().includes(q));
    return send(res, 200, { requests: rows });
  }
  if (url.pathname === '/api/requests' && req.method === 'POST') {
    const body = await readJson(req);
    const required = ['business', 'title', 'recipient', 'subject', 'body'];
    const missing = required.filter(k => !String(body[k] || '').trim());
    if (missing.length) return send(res, 400, { error: `Missing: ${missing.join(', ')}` });
    const now = new Date().toISOString();
    const request = {
      id: `req-${crypto.randomUUID()}`, business: String(body.business), type: 'email-approval',
      title: String(body.title), recipient: String(body.recipient), subject: String(body.subject),
      body: String(body.body), requesterId: current.id, status: 'pending', version: 1,
      createdAt: now, updatedAt: now, decision: null
    };
    store.requests.unshift(request);
    audit(current.id, 'request.created', request.id, `${current.name} created ${request.title}`);
    store.users.filter(u => u.role === 'approver').forEach(u => notify(u.id, request.id, `New approval request: ${request.title}`));
    return send(res, 201, { request });
  }

  const match = url.pathname.match(/^\/api\/requests\/([^/]+)(?:\/(decide|decision))?$/);
  if (match) {
    const request = store.requests.find(r => r.id === decodeURIComponent(match[1]));
    if (!request || !canSee(current, request)) return send(res, 404, { error: 'Request not found' });
    if (!match[2] && req.method === 'GET') return send(res, 200, { request });
    if (match[2] === 'decision' && req.method === 'GET') {
      return send(res, 200, { requestId: request.id, status: request.status, version: request.version, decision: request.decision, nextAction: request.nextAction || null });
    }
    if (match[2] === 'decide' && req.method === 'POST') {
      if (current.role !== 'approver') return send(res, 403, { error: 'Approver only' });
      if (request.requesterId === current.id) return send(res, 403, { error: 'Requester cannot approve their own request' });
      const body = await readJson(req);
      const map = { approve: 'approved', reject: 'rejected', request_changes: 'changes_requested' };
      if (!map[body.decision]) return send(res, 400, { error: 'Decision must be approve, reject, or request_changes' });
      request.status = map[body.decision];
      request.updatedAt = new Date().toISOString();
      request.decision = { decision: body.decision, status: request.status, note: String(body.note || ''), actorId: current.id, actorName: current.name, version: request.version, at: request.updatedAt, stamp: `${request.status.toUpperCase()} by ${current.name} · v${request.version} · ${request.updatedAt}` };
      const mitchel = /mitchel/i.test(`${request.title} ${request.body}`);
      request.nextAction = body.decision === 'approve'
        ? { title: mitchel ? 'Await payment / print order next week; swap real WhatsApp QR before print' : request.recipient === 'internal-record' ? 'Record approved; verify flagged items and review monthly' : 'Requester Muse may send the approved exact version', owner: mitchel || request.recipient === 'internal-record' ? 'Tee' : 'Requester Muse', status: 'open', createdAt: request.updatedAt, externalSend: false }
        : body.decision === 'reject'
          ? { title: 'Do not send; revise or close with reason', owner: 'Requester', status: 'open', createdAt: request.updatedAt, externalSend: false }
          : { title: 'Revise full body and resubmit as a new version', owner: 'Requester', status: 'open', createdAt: request.updatedAt, externalSend: false };
      audit(current.id, `request.${request.status}`, request.id, `${request.decision.stamp}. Next action: ${request.nextAction.title}`);
      notify(request.requesterId, request.id, `Decision returned: ${request.title} is ${request.status.replace('_', ' ')}. Next: ${request.nextAction.title}`);
      notify(current.id, request.id, `Next action created: ${request.nextAction.title}`);
      return send(res, 200, { request, decision: request.decision, nextAction: request.nextAction });
    }
  }
  if (url.pathname === '/api/calendar' && req.method === 'GET') {
    const rows = [...(store.calendar || [])].sort((a,b)=>String(a.start).localeCompare(String(b.start)));
    return send(res, 200, { events: rows, counts: { total: rows.length, trusted: rows.filter(e=>e.status==='trusted').length, candidate: rows.filter(e=>e.status==='candidate').length } });
  }
  if (url.pathname === '/api/calendar/import' && req.method === 'POST') {
    if (current.role !== 'approver') return send(res, 403, { error: 'Approver only' });
    const body = await readJson(req); const incoming = Array.isArray(body.events) ? body.events : [];
    let added=0, updated=0;
    for (const e of incoming) {
      if (!e.title || !e.start) continue;
      const key = e.sourceId || `${e.source||'manual'}:${e.title}:${e.start}`;
      const row = { id: `cal-${crypto.createHash('sha256').update(key).digest('hex').slice(0,16)}`, sourceId:key, title:String(e.title), start:String(e.start), end:String(e.end||e.start), allDay:!!e.allDay, location:String(e.location||''), source:String(e.source||'manual'), status:e.status==='candidate'?'candidate':'trusted', note:String(e.note||''), updatedAt:new Date().toISOString() };
      const ix=(store.calendar||[]).findIndex(x=>x.sourceId===key);
      if (ix>=0){store.calendar[ix]={...store.calendar[ix],...row,id:store.calendar[ix].id};updated++;}else{store.calendar.push(row);added++;}
    }
    audit(current.id,'calendar.import',null,`Calendar import added ${added}, updated ${updated}`);
    return send(res,200,{ok:true,added,updated,total:store.calendar.length});
  }
  const calMatch = url.pathname.match(/^\/api\/calendar\/([^/]+)\/decide$/);
  if (calMatch && req.method === 'POST') {
    if (current.role !== 'approver') return send(res, 403, { error: 'Approver only' });
    const ev=(store.calendar||[]).find(x=>x.id===decodeURIComponent(calMatch[1])); if(!ev) return send(res,404,{error:'Event not found'});
    const body=await readJson(req); ev.status=body.decision==='approve'?'trusted':'rejected'; ev.decision={decision:body.decision,by:current.name,at:new Date().toISOString(),stamp:`${ev.status.toUpperCase()} by ${current.name}`};
    audit(current.id,`calendar.${ev.status}`,ev.id,`${ev.decision.stamp}: ${ev.title}`);
    notify(current.id,ev.id,`Calendar ${ev.status}: ${ev.title}`);
    return send(res,200,{event:ev});
  }
  if (url.pathname === '/api/notifications') {
    return send(res, 200, { notifications: store.notifications.filter(n => n.userId === current.id) });
  }
  if (url.pathname === '/api/audit') {
    const rows = current.role === 'approver' ? store.audit : store.audit.filter(a => a.actorId === current.id || store.requests.some(r => r.id === a.requestId && r.requesterId === current.id));
    return send(res, 200, { audit: rows });
  }
  return send(res, 404, { error: 'Not found' });
}

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/') || url.pathname === '/health') return await handleApi(req, res, url);
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const full = path.normalize(path.join(PUBLIC, file));
    if (!full.startsWith(PUBLIC) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404); return res.end('Not found');
    }
    send(res, 200, fs.readFileSync(full), types[path.extname(full)] || 'application/octet-stream');
  } catch (error) {
    send(res, 500, { error: 'Server error', detail: error.message });
  }
});
if (require.main === module) server.listen(PORT, '127.0.0.1', () => console.log(`TAIG NOW staging http://127.0.0.1:${PORT}`));
module.exports = { server };
