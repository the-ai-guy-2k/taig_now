const $ = id => document.getElementById(id);
let token = localStorage.getItem('taigNowToken') || '';
let me = null, requests = [], selected = null, modules = [], books = null, calendarEvents = [];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const basePath = location.pathname.endsWith('/') ? location.pathname : location.pathname.replace(/[^/]*$/, '');
async function api(path, options = {}) {
  const res = await fetch(basePath + path.replace(/^\//, ''), { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(options.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
function show(view) {
  document.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('active', p.dataset.panel === view));
  document.querySelectorAll('.nav').forEach(b => b.classList.toggle('active', b.dataset.view === view));
}
document.querySelectorAll('.nav').forEach(b => b.onclick = () => show(b.dataset.view));
function requestCard(r) {
  return `<button class="item" onclick="selectRequest('${r.id}')"><span class="status ${r.status}">${esc(r.status.replace('_',' '))}</span>
  <h3>${esc(r.title)}</h3><small>${esc(r.business)} · ${esc(r.recipient)} · v${r.version}</small><p>${esc(r.subject)}</p></button>`;
}
window.selectRequest = id => { selected = requests.find(r => r.id === id); renderDetail(); show('requests'); };
function renderDetail() {
  if (!selected) return;
  const canDecide = me.role === 'approver' && selected.requesterId !== me.id && selected.status === 'pending';
  $('detail').innerHTML = `<span class="status ${selected.status}">${esc(selected.status.replace('_',' '))}</span>
    <h3>${esc(selected.title)}</h3><p class="meta">${esc(selected.business)} · To ${esc(selected.recipient)} · Version ${selected.version}</p>
    <p><strong>Subject:</strong> ${esc(selected.subject)}</p><h4>Full exact body</h4><pre>${esc(selected.body)}</pre>
    ${selected.decision ? `<div class="decision-stamp"><strong>${esc(selected.decision.stamp || selected.decision.status)}</strong>${selected.decision.note ? `<p>${esc(selected.decision.note)}</p>` : ''}</div>` : ''}
    ${selected.nextAction ? `<div class="next-action"><span>Next action</span><strong>${esc(selected.nextAction.title)}</strong><small>Owner: ${esc(selected.nextAction.owner)} · Status: ${esc(selected.nextAction.status)} · No external send/print/spend</small></div>` : ''}
    ${canDecide ? `<label>Decision note<input id="decisionNote" placeholder="Optional note"></label><div class="actions">
      <button class="approve" onclick="decide('approve')">Approve</button><button class="reject" onclick="decide('reject')">Reject</button>
      <button class="changes" onclick="decide('request_changes')">Request changes</button></div>` : ''}`;
}
window.decide = async decision => {
  const data = await api(`/api/requests/${selected.id}/decide`, { method: 'POST', body: JSON.stringify({ decision, note: $('decisionNote').value }) });
  selected = data.request; await load();
};
const money = cents => `$${(Number(cents || 0) / 100).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
function renderModules() {
  $('moduleList').innerHTML = modules.map(m => `<article class="card biz"><span>${esc(m.kind)}</span><strong>${esc(m.name)}</strong><p class="module-status">${esc(m.status.replaceAll('-', ' '))}</p><p>${esc(m.description)}</p>${m.id === 'taig-books' ? '<button onclick="show(\'books\')">Open TAIG Books</button>' : ''}</article>`).join('');
}
function renderBooks() {
  if (!books) return;
  const s = books.summary;
  $('booksSummary').innerHTML = [
    ['Receivables', s.receivablesCents, 'Who owes Tee money'],
    ['Overdue', s.overdueCents, 'Past due balance'],
    ['Collected', s.collectedCents, 'Payments received'],
    ['Expenses', s.expenseCents, 'Job costs recorded'],
    ['Upcoming bills', s.upcomingBillsCents, 'Bills and payments coming'],
    ['Invoiced', s.invoicedCents, 'Total billed']
  ].map(([label, value, note]) => `<article class="card biz"><span>${label}</span><div class="money">${money(value)}</div><p>${note}</p></article>`).join('');
  if (s.limited) {
    $('whoOwes').innerHTML = '<p>Limited summary for requester role. Financial detail is approver-only.</p>';
    $('upcomingBills').innerHTML = `<p>${money(s.upcomingBillsCents)} upcoming.</p>`;
    $('profitJobs').innerHTML = '<p>Profit detail is approver-only.</p>';
    $('booksInvoices').innerHTML = ''; $('booksMoney').innerHTML = '';
    return;
  }
  $('whoOwes').innerHTML = s.whoOwes.map(x => `<div class="item"><strong>${esc(x.customerName)} · ${money(x.balanceCents)}</strong><p>${esc(x.jobTitle)} · ${esc(x.invoiceNumber)}</p><small>Due ${esc(x.dueAt)}${x.overdue ? ' · overdue' : ''}</small></div>`).join('') || '<p>Nobody owes money.</p>';
  $('upcomingBills').innerHTML = s.upcomingBills.map(b => `<div class="item"><strong>${esc(b.vendor)} · ${money(b.amountCents)}</strong><p>${esc(b.category)}</p><small>Due ${esc(b.dueAt)}</small></div>`).join('');
  $('profitJobs').innerHTML = s.profitPerJob.map(j => `<div class="item"><strong>${esc(j.title)} · billed profit ${money(j.billedProfitCents)}</strong><p>${esc(j.customerName)} · invoiced ${money(j.invoicedCents)} · collected ${money(j.collectedCents)} · expenses ${money(j.expenseCents)} · balance ${money(j.balanceCents)}</p><small>Cash profit ${money(j.cashProfitCents)} · ${esc(j.status)}</small></div>`).join('');
  $('booksInvoices').innerHTML = (books.invoices || []).map(i => `<div class="item"><strong>${esc(i.number)} · ${money(i.balanceCents)} balance</strong><p>${esc(i.customerName)} · ${esc(i.jobTitle)}</p><small>${esc(i.status)} · due ${esc(i.dueAt)}${i.overdue ? ' · overdue' : ''}</small></div>`).join('');
  $('booksMoney').innerHTML = [...(books.payments || []).map(p => `<div class="item"><strong>Payment ${money(p.amountCents)}</strong><small>${esc(p.method)} · ${esc(p.receivedAt)}</small></div>`),
    ...(books.expenses || []).map(e => `<div class="item"><strong>Expense ${money(e.amountCents)} · ${esc(e.vendor)}</strong><small>${esc(e.category)} · ${esc(e.spentAt)} · receipt ${esc(e.receiptId)}</small></div>`)].join('');
}
function renderCalendar(){
  const trusted=calendarEvents.filter(e=>e.status==='trusted'), cand=calendarEvents.filter(e=>e.status==='candidate');
  $('calendarCounts').textContent=`${trusted.length} trusted · ${cand.length} candidate needing second gate · Outlook primary, email/text/convo labeled`;
  $('calendarList').innerHTML=calendarEvents.filter(e=>e.status!=='rejected').map(e=>`<div class="item" onclick="showCalendarDetail('${e.id}')" style="cursor:pointer"><span class="status ${e.status==='trusted'?'approved':'pending'}">${esc(e.status)}</span><h3>${esc(e.title)}</h3><p>${esc(e.allDay?e.start.slice(0,10):new Date(e.start).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET')}${e.location?' · '+esc(e.location):''}</p><small>Source: ${esc(e.source)}${e.note?' · '+esc(e.note):''} · Tap for detail</small>${e.status==='candidate'&&me.role==='approver'?`<div class="actions"><button class="approve" onclick="decideCalendar('${e.id}','approve')">Approve trusted</button><button class="reject" onclick="decideCalendar('${e.id}','reject')">Reject</button></div>`:''}</div>`).join('')||'<p>No calendar events.</p>';
}
window.showCalendarDetail=id=>{const e=calendarEvents.find(x=>x.id===id);if(!e)return;const when=e.allDay?e.start.slice(0,10):new Date(e.start).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET';
 const why=e.status==='candidate'?'Candidate because it came from email/text/convo/memory, not Outlook primary. It is not trusted until you approve it.':'Trusted because it came from Outlook primary or a confirmed reminder.';
 const consequence=e.status==='candidate'?'Approve trusted: moves it to trusted calendar, stamps your decision, creates notification/audit. Reject: removes it from active calendar view. Neither sends email, invite, print, or spend.':'Already trusted. Opening detail changes nothing.';
 const next=e.title.includes('Printify')?'Next action if approved: before Dec 28, decide retain product in Printify My Products > To be removed > Retain product, or let that 1 product listing be removed. Design files unaffected.':e.title.includes('Mitchel')?'Next action if approved: await payment/print order, swap real WhatsApp QR before print.':e.title.includes('Atlantic')?'Next action if approved: watch for HR decision, flag Tee immediately.':'Next action if approved: keep on trusted calendar and surface as date approaches.';
 $('calendarDetail').classList.remove('hidden');$('calendarDetail').innerHTML=`<span class="status ${e.status==='trusted'?'approved':'pending'}">${esc(e.status)}</span><h3>${esc(e.title)}</h3><p><strong>When:</strong> ${esc(when)}${e.location?`<br><strong>Where:</strong> ${esc(e.location)}`:''}</p><p><strong>What it is:</strong> ${esc(e.note||e.title)}</p><p><strong>Why this status:</strong> ${why}</p><p><strong>Source evidence:</strong> ${esc(e.source)}${e.note?' · '+esc(e.note):''}</p><p><strong>If you approve/reject:</strong> ${consequence}</p><p><strong>Next action:</strong> ${next}</p>${e.status==='candidate'&&me.role==='approver'?`<div class="actions"><button class="approve" onclick="decideCalendar('${e.id}','approve')">Approve trusted</button><button class="reject" onclick="decideCalendar('${e.id}','reject')">Reject</button></div>`:''}`;$('calendarDetail').scrollIntoView({behavior:'smooth',block:'start'});};
window.decideCalendar=async(id,decision)=>{await api(`/api/calendar/${id}/decide`,{method:'POST',body:JSON.stringify({decision})});await load();show('calendar');};
async function load() {
  requests = (await api('/api/requests')).requests;
  if (selected) selected = requests.find(r => r.id === selected.id) || selected;
  $('requestList').innerHTML = requests.map(requestCard).join('') || '<p>No requests.</p>';
  $('homeRequests').innerHTML = requests.filter(r => r.status === 'pending').map(requestCard).join('') || '<div class="card">Nothing waiting.</div>';
  $('itsCount').textContent = `${requests.filter(r => r.business === 'TAIG ITS' && r.status === 'pending').length} waiting`;
  $('archiveList').innerHTML = requests.map(requestCard).join('');
  const notes = (await api('/api/notifications')).notifications;
  $('notes').innerHTML = notes.map(n => `<div class="item"><strong>${esc(n.message)}</strong><br><small>${new Date(n.at).toLocaleString()}</small></div>`).join('') || '<p>No notifications.</p>';
  const audit = (await api('/api/audit')).audit;
  $('auditList').innerHTML = audit.map(a => `<div class="item"><strong>${esc(a.action)}</strong><p>${esc(a.detail)}</p><small>${new Date(a.at).toLocaleString()}</small></div>`).join('');
  modules = (await api('/api/modules')).modules;
  renderModules();
  const scheduler = (await api('/api/modules/scheduler/summary')).scheduler;
  $('schedulerStub').innerHTML = `<p>${esc(scheduler.note)}</p>` + scheduler.planned.map(j => `<div class="item"><strong>${esc(j.title)}</strong><small>${esc(j.status)}</small></div>`).join('');
  const summary = (await api('/api/modules/taig-books/summary')).summary;
  books = { summary };
  if (!summary.limited) {
    books.invoices = (await api('/api/modules/taig-books/invoices')).invoices;
    books.payments = (await api('/api/modules/taig-books/payments')).payments;
    books.expenses = (await api('/api/modules/taig-books/expenses')).expenses;
  }
  renderBooks();
  calendarEvents=(await api('/api/calendar')).events; renderCalendar();
  renderDetail();
}
$('loginBtn').onclick = async () => {
  try {
    const data = await fetch(basePath + 'api/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ email: $('email').value, password: $('password').value }) }).then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error); return d; });
    token = data.token; me = data.user; localStorage.setItem('taigNowToken', token);
    $('login').classList.add('hidden'); $('app').classList.remove('hidden'); $('who').textContent = `${me.name} · ${me.role}`; await load();
  } catch (e) { $('loginError').textContent = e.message; }
};
$('logout').onclick = () => { localStorage.removeItem('taigNowToken'); location.reload(); };
$('newForm').onsubmit = async e => {
  e.preventDefault();
  const data = await api('/api/requests', { method: 'POST', body: JSON.stringify({ business: $('business').value, title: $('title').value, recipient: $('recipient').value, subject: $('subject').value, body: $('body').value }) });
  selected = data.request; $('newStatus').textContent = 'Submitted for approval.'; await load(); show('requests');
};
$('search').oninput = async () => {
  const rows = (await api(`/api/requests?q=${encodeURIComponent($('search').value)}`)).requests;
  $('archiveList').innerHTML = rows.map(requestCard).join('') || '<p>No archive matches.</p>';
};
if (token) api('/api/me').then(async data => { me = data.user; $('login').classList.add('hidden'); $('app').classList.remove('hidden'); $('who').textContent = `${me.name} · ${me.role}`; await load(); }).catch(() => localStorage.removeItem('taigNowToken'));
