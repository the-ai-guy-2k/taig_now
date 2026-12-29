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
function renderModules() { if(!$('moduleList'))return;
  $('moduleList').innerHTML = modules.map(m => `<article class="card biz"><span>${esc(m.kind)}</span><strong>${esc(m.name)}</strong><p class="module-status">${esc(m.status.replaceAll('-', ' '))}</p><p>${esc(m.description)}</p>${m.id === 'taig-books' ? '<button onclick="show(\'books\')">Open TAIG Books</button>' : ''}</article>`).join('');
}
function renderBooks() {
  if (!books || !$('booksSummary')) return;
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
function calendarDetailHtml(e){
 const when=e.allDay?e.start.slice(0,10):new Date(e.start).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET';
 const why=e.status==='candidate'?'This is sitting as a candidate because it came from email, text, convo, or memory — not Outlook. It does not become trusted until you say so.':'This one is already trusted, from Outlook or a confirmed reminder.';
 const consequence=e.status==='candidate'?'If you approve, it moves to your trusted calendar, stamps your decision, and logs proof. If you reject, it leaves the active view. Either way nothing sends, no invite, no print, no spend.':'Opening this changes nothing.';
 const next=e.title.includes('Printify')?'Before Dec 28, decide: retain it in Printify under My Products, then To be removed, then Retain product — or let that one listing go. Your design files are safe either way.':e.title.includes('Mitchel')?'Await payment and print order, and swap in the real WhatsApp QR before anything prints.':e.title.includes('Atlantic')?'Watch for the HR decision and flag you the moment it lands.':'Keep it on the trusted calendar and surface it as the date gets close.';
 return `<div class="cal-detail"><p><strong>When:</strong> ${esc(when)}${e.location?`<br><strong>Where:</strong> ${esc(e.location)}`:''}</p><p><strong>Here is the deal:</strong> ${esc(e.note||e.title)}</p><p><strong>Why it needs your call:</strong> ${why}</p><p><strong>Where I found it:</strong> ${esc(e.source)}</p><p><strong>What your tap does:</strong> ${consequence}</p><p><strong>Next step:</strong> ${next}</p>${e.status==='candidate'&&me.role==='approver'?`<div class="actions"><button class="approve" onclick="event.stopPropagation();decideCalendar('${e.id}','approve')">Approve trusted</button><button class="reject" onclick="event.stopPropagation();decideCalendar('${e.id}','reject')">Reject</button></div>`:''}</div>`;
}
function renderCalendar(){
  const trusted=calendarEvents.filter(e=>e.status==='trusted'), cand=calendarEvents.filter(e=>e.status==='candidate');
  $('calendarCounts').textContent=`${trusted.length} trusted · ${cand.length} candidate needing second gate · Outlook primary, email/text/convo labeled`;
  $('calendarList').innerHTML=calendarEvents.filter(e=>e.status!=='rejected').map(e=>`<div class="item cal-item" id="cal-${e.id}"><button class="cal-head" onclick="toggleCalendarDetail('${e.id}')" aria-expanded="false"><span class="status ${e.status==='trusted'?'approved':'pending'}">${esc(e.status)}</span><h3>${esc(e.title)}</h3><p>${esc(e.allDay?e.start.slice(0,10):new Date(e.start).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET')}${e.location?' · '+esc(e.location):''}</p><small>Source: ${esc(e.source)} · <span class="cal-more">Read more ▾</span></small></button><div class="cal-expand hidden" id="cal-detail-${e.id}">${calendarDetailHtml(e)}</div></div>`).join('')||'<p>No calendar events.</p>';
}
window.toggleCalendarDetail=id=>{const box=$('cal-detail-'+id);const head=document.querySelector(`#cal-${CSS.escape(id)} .cal-head`);const open=box.classList.toggle('hidden')===false;head.setAttribute('aria-expanded',String(open));head.querySelector('.cal-more').textContent=open?'Show less ▴':'Read more ▾';};
window.showCalendarDetail=window.toggleCalendarDetail;
window.decideCalendar=async(id,decision)=>{await api(`/api/calendar/${id}/decide`,{method:'POST',body:JSON.stringify({decision})});await load();show('calendar');};
async function load() {
  requests = (await api('/api/requests')).requests;
  if (selected) selected = requests.find(r => r.id === selected.id) || selected;
  $('requestList').innerHTML = requests.map(requestCard).join('') || '<p>No requests.</p>';
  const _hr=$('homeRequests'); if(_hr)_hr.innerHTML = requests.filter(r => r.status === 'pending').map(requestCard).join('') || '<div class="card">Nothing waiting.</div>';
  const _ic=$('itsCount'); if(_ic)_ic.textContent = `${requests.filter(r => r.business === 'TAIG ITS' && r.status === 'pending').length} waiting`;
  const _al=$('archiveList'); if(_al)_al.innerHTML = requests.map(requestCard).join('');
  const notes = (await api('/api/notifications')).notifications;
  const _n=$('notes'); if(_n)_n.innerHTML = notes.map(n => `<div class="item"><strong>${esc(n.message)}</strong><br><small>${new Date(n.at).toLocaleString()}</small></div>`).join('') || '<p>No notifications.</p>';
  const audit = (await api('/api/audit')).audit;
  const _au=$('auditList'); if(_au)_au.innerHTML = audit.map(a => `<div class="item"><strong>${esc(a.action)}</strong><p>${esc(a.detail)}</p><small>${new Date(a.at).toLocaleString()}</small></div>`).join('');
  modules = (await api('/api/modules')).modules;
  renderModules();
  const scheduler = (await api('/api/modules/scheduler/summary')).scheduler;
  const _ss=$('schedulerStub'); if(_ss)_ss.innerHTML = `<p>${esc(scheduler.note)}</p>` + scheduler.planned.map(j => `<div class="item"><strong>${esc(j.title)}</strong><small>${esc(j.status)}</small></div>`).join('');
  const summary = (await api('/api/modules/taig-books/summary')).summary;
  books = { summary };
  if (!summary.limited) {
    books.invoices = (await api('/api/modules/taig-books/invoices')).invoices;
    books.payments = (await api('/api/modules/taig-books/payments')).payments;
    books.expenses = (await api('/api/modules/taig-books/expenses')).expenses;
  }
  renderBooks();
  calendarEvents=(await api('/api/calendar')).events; renderCalendar(); const oa=$('opsApprovals'); if(oa)oa.textContent=`${requests.filter(r=>r.status==='pending').length} waiting`; const oc=$('opsCalendar'); if(oc)oc.textContent=`${calendarEvents.filter(e=>e.status==='candidate').length} candidates · ${calendarEvents.filter(e=>e.status==='trusted').length} trusted`; const la=$('landingApprovals'); if(la)la.innerHTML=requests.filter(r=>r.status==='pending').map(requestCard).join('')||'<p>Nothing waiting.</p>';
  const lc=$('landingCalendar'); if(lc)lc.innerHTML=calendarEvents.filter(e=>e.status!=='rejected').slice(0,5).map(e=>`<div class="item"><strong>${esc(e.title)}</strong><p>${esc(e.allDay?e.start.slice(0,10):new Date(e.start).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET')} · ${esc(e.source)} · ${esc(e.status)}</p><small>Expand in Calendar for details</small></div>`).join('');
  const le=$('landingEmail'); if(le)le.innerHTML=['TAIG ITS','TAIG2K','Personal'].map(d=>`<div class="item"><strong>${d}</strong><p>${requests.filter(r=>r.business===d&&r.status==='pending').length} approval email(s) waiting · profile summary PARTIAL</p></div>`).join('');
  const lu=$('landingUpdates'); if(lu)lu.innerHTML=requests.slice(0,5).map(r=>`<div class="item"><strong>${esc(r.business)} · ${esc(r.title)}</strong><small>${esc(r.status)}</small></div>`).join('');
  const ic=$('itsContent'); if(ic)ic.innerHTML=requests.filter(r=>r.business==='TAIG ITS').map(requestCard).join('')||'<p>No ITS content.</p>';
  const bb=$('buildBoard'); if(bb)bb.innerHTML=modules.map(m=>`<div class="item"><strong>${esc(m.name)}</strong><small>${esc(m.status)} · ${esc(m.description)}</small></div>`).join('');
  const om=$('opsMoney'); if(om&&books)om.textContent=`${money(books.summary.receivablesCents)} receivables`;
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
const _nf=$('newForm'); if(_nf)_nf.onsubmit = async e => {
  e.preventDefault();
  const data = await api('/api/requests', { method: 'POST', body: JSON.stringify({ business: $('business').value, title: $('title').value, recipient: $('recipient').value, subject: $('subject').value, body: $('body').value }) });
  selected = data.request; $('newStatus').textContent = 'Submitted for approval.'; await load(); show('requests');
};
const _search=$('search'); if(_search)_search.oninput = async () => {
  const rows = (await api(`/api/requests?q=${encodeURIComponent($('search').value)}`)).requests;
  const _al=$('archiveList'); if(_al)_al.innerHTML = rows.map(requestCard).join('') || '<p>No archive matches.</p>';
};
if (token) api('/api/me').then(async data => { me = data.user; $('login').classList.add('hidden'); $('app').classList.remove('hidden'); $('who').textContent = `${me.name} · ${me.role}`; await load(); }).catch(() => localStorage.removeItem('taigNowToken'));

// Loop Kanban (Tee Option 1) — real close loops, honest stale counts
let loops=[
 {id:'clerge-reply',name:'Clerge reply',col:'close',status:'waiting reply',age:22,next:'Send/confirm reply',owner:'Tee',rel:'Clerge'},
 {id:'mo-site',name:'Mo site link',col:'close',status:'ready to share',age:18,next:'Send site link',owner:'Tee',rel:'Mo'},
 {id:'clerge-card',name:'Clerge card pick',col:'close',status:'awaiting pick',age:16,next:'Get card pick',owner:'Clerge',rel:'Clerge'},
 {id:'musty-pres',name:'Musty presentation send approval',col:'close',status:'awaiting Tee approval',age:15,next:'Tee approve send',owner:'Tee',rel:'Musty'},
];
function renderLoops(){const q=($('loopSearch')?.value||'').toLowerCase();
 $('loopCounts').innerHTML=['close','untouched','touched'].map(c=>`<span>${c}: ${loops.filter(l=>l.col===c).length}</span>`).join('')+'<span>snapshot Dec 6 stale</span>';
 for(const c of ['close','untouched','touched']){const el=$('col-'+c);if(el)el.innerHTML=loops.filter(l=>l.col===c&&l.name.toLowerCase().includes(q)).map(l=>`<article class="loop-card"><button class="cal-head" onclick="document.getElementById('loop-${l.id}').classList.toggle('hidden')"><strong>${esc(l.name)}</strong><small>${esc(l.status)} · ${l.age}d ${l.age>14?'<span class=stale>stale >14d</span>':''}</small></button><div id="loop-${l.id}" class="hidden"><p>Next: ${esc(l.next)}<br>Owner: ${esc(l.owner)}<br>Related: ${esc(l.rel)}</p><button onclick="loopAct('${l.id}','touch')">Touch</button> <button onclick="loopAct('${l.id}','close')">Close</button> <button onclick="loopAct('${l.id}','snooze')">Snooze</button></div></article>`).join('')||'<p>None listed — not invented.</p>';}}
window.loopAct=(id,act)=>{const l=loops.find(x=>x.id===id);if(act==='close'&&!confirm('Close loop: '+l.name+'? Tee confirm required.'))return;
 if(act==='touch'){l.col='touched';l.age=0;l.status='touched today';}
 if(act==='close'){loops=loops.filter(x=>x.id!==id);}
 if(act==='snooze'){l.status='snoozed';}
 renderLoops();};
const _ls=$('loopSearch');if(_ls)_ls.oninput=renderLoops;renderLoops();

// Standing Tee Dec 29: latest-info auto-update, no approval ask
setInterval(()=>{if(token)load().catch(()=>{});},60000);
