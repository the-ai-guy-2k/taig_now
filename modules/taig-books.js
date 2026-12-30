function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
function seedBooks() {
  return {
    demo: true,
    note: 'Fictional demo data only. No real customers, balances, bank data, or private operator data.',
    customers: [
      { id: 'cust-demo-body', name: 'Demo Body Shop', business: 'TAIG ITS', email: 'owner@demo-body.example', phone: '555-0101' },
      { id: 'cust-demo-lawn', name: 'Demo Lawn Co', business: 'TAIG ITS', email: 'owner@demo-lawn.example', phone: '555-0102' },
      { id: 'cust-demo-retail', name: 'Demo Retail Store', business: 'TAIG2K', email: 'owner@demo-retail.example', phone: '555-0103' }
    ],
    jobs: [
      { id: 'job-demo-cards', customerId: 'cust-demo-body', title: 'Business cards and intake setup', status: 'in-progress', business: 'TAIG ITS' },
      { id: 'job-demo-frontdesk', customerId: 'cust-demo-lawn', title: 'Front desk pilot', status: 'scheduled', business: 'TAIG ITS' },
      { id: 'job-demo-inventory', customerId: 'cust-demo-retail', title: 'Inventory cleanup', status: 'completed', business: 'TAIG2K' }
    ],
    estimates: [
      { id: 'est-demo-1', customerId: 'cust-demo-body', jobId: 'job-demo-cards', amountCents: 70000, status: 'accepted', createdAt: daysFromNow(-10) },
      { id: 'est-demo-2', customerId: 'cust-demo-lawn', jobId: 'job-demo-frontdesk', amountCents: 120000, status: 'accepted', createdAt: daysFromNow(-4) }
    ],
    invoices: [
      { id: 'inv-demo-1', number: 'DEMO-1001', customerId: 'cust-demo-body', jobId: 'job-demo-cards', amountCents: 70000, status: 'partial', issuedAt: daysFromNow(-9), dueAt: daysFromNow(-2) },
      { id: 'inv-demo-2', number: 'DEMO-1002', customerId: 'cust-demo-lawn', jobId: 'job-demo-frontdesk', amountCents: 120000, status: 'open', issuedAt: daysFromNow(-3), dueAt: daysFromNow(11) },
      { id: 'inv-demo-3', number: 'DEMO-1003', customerId: 'cust-demo-retail', jobId: 'job-demo-inventory', amountCents: 45000, status: 'paid', issuedAt: daysFromNow(-20), dueAt: daysFromNow(-6) }
    ],
    payments: [
      { id: 'pay-demo-1', invoiceId: 'inv-demo-1', customerId: 'cust-demo-body', jobId: 'job-demo-cards', amountCents: 20000, method: 'demo-card', receivedAt: daysFromNow(-5) },
      { id: 'pay-demo-2', invoiceId: 'inv-demo-3', customerId: 'cust-demo-retail', jobId: 'job-demo-inventory', amountCents: 45000, method: 'demo-transfer', receivedAt: daysFromNow(-7) }
    ],
    expenses: [
      { id: 'exp-demo-1', jobId: 'job-demo-cards', vendor: 'Demo Print Supplier', category: 'printing', amountCents: 18000, spentAt: daysFromNow(-8), receiptId: 'rcpt-demo-1' },
      { id: 'exp-demo-2', jobId: 'job-demo-frontdesk', vendor: 'Demo Software', category: 'software', amountCents: 4900, spentAt: daysFromNow(-2), receiptId: 'rcpt-demo-2' },
      { id: 'exp-demo-3', jobId: 'job-demo-inventory', vendor: 'Demo Labels', category: 'supplies', amountCents: 6500, spentAt: daysFromNow(-12), receiptId: 'rcpt-demo-3' }
    ],
    receipts: [
      { id: 'rcpt-demo-1', expenseId: 'exp-demo-1', label: 'Demo print receipt', storedAt: daysFromNow(-8) },
      { id: 'rcpt-demo-2', expenseId: 'exp-demo-2', label: 'Demo software receipt', storedAt: daysFromNow(-2) },
      { id: 'rcpt-demo-3', expenseId: 'exp-demo-3', label: 'Demo labels receipt', storedAt: daysFromNow(-12) }
    ],
    bills: [
      { id: 'bill-demo-hosting', vendor: 'Demo Hosting', category: 'hosting', amountCents: 2500, dueAt: daysFromNow(3), status: 'upcoming' },
      { id: 'bill-demo-print', vendor: 'Demo Print Supplier', category: 'printing', amountCents: 18000, dueAt: daysFromNow(7), status: 'upcoming' },
      { id: 'bill-demo-software', vendor: 'Demo Software', category: 'software', amountCents: 4900, dueAt: daysFromNow(14), status: 'upcoming' }
    ]
  };
}
function invoicePaidCents(books, invoiceId) {
  return books.payments.filter(p => p.invoiceId === invoiceId).reduce((sum, p) => sum + p.amountCents, 0);
}
function enrichInvoices(books) {
  const today = new Date().toISOString().slice(0, 10);
  return books.invoices.map(inv => {
    const paidCents = invoicePaidCents(books, inv.id);
    const balanceCents = Math.max(0, inv.amountCents - paidCents);
    return { ...inv, paidCents, balanceCents, overdue: balanceCents > 0 && inv.dueAt < today,
      customerName: books.customers.find(c => c.id === inv.customerId)?.name || inv.customerId,
      jobTitle: books.jobs.find(j => j.id === inv.jobId)?.title || inv.jobId };
  });
}
function profitPerJob(books) {
  const invoices = enrichInvoices(books);
  return books.jobs.map(job => {
    const invoicedCents = invoices.filter(i => i.jobId === job.id).reduce((s, i) => s + i.amountCents, 0);
    const collectedCents = books.payments.filter(p => p.jobId === job.id).reduce((s, p) => s + p.amountCents, 0);
    const expenseCents = books.expenses.filter(e => e.jobId === job.id).reduce((s, e) => s + e.amountCents, 0);
    const balanceCents = invoices.filter(i => i.jobId === job.id).reduce((s, i) => s + i.balanceCents, 0);
    return { jobId: job.id, title: job.title, customerId: job.customerId,
      customerName: books.customers.find(c => c.id === job.customerId)?.name || job.customerId,
      status: job.status, invoicedCents, collectedCents, expenseCents, balanceCents,
      billedProfitCents: invoicedCents - expenseCents, cashProfitCents: collectedCents - expenseCents };
  });
}
function booksSummary(books) {
  const invoices = enrichInvoices(books);
  const open = invoices.filter(i => i.balanceCents > 0);
  const whoOwes = open.map(i => ({ customerId: i.customerId, customerName: i.customerName, jobId: i.jobId, jobTitle: i.jobTitle,
    invoiceId: i.id, invoiceNumber: i.number, balanceCents: i.balanceCents, dueAt: i.dueAt, overdue: i.overdue }))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const upcomingBills = books.bills.filter(b => b.status === 'upcoming').sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return {
    demo: true,
    receivablesCents: open.reduce((s, i) => s + i.balanceCents, 0),
    overdueCents: open.filter(i => i.overdue).reduce((s, i) => s + i.balanceCents, 0),
    invoicedCents: invoices.reduce((s, i) => s + i.amountCents, 0),
    collectedCents: books.payments.reduce((s, p) => s + p.amountCents, 0),
    expenseCents: books.expenses.reduce((s, e) => s + e.amountCents, 0),
    upcomingBillsCents: upcomingBills.reduce((s, b) => s + b.amountCents, 0),
    whoOwes, upcomingBills, profitPerJob: profitPerJob(books),
    counts: { customers: books.customers.length, jobs: books.jobs.length, estimates: books.estimates.length,
      invoices: books.invoices.length, payments: books.payments.length, expenses: books.expenses.length,
      receipts: books.receipts.length, bills: books.bills.length }
  };
}
module.exports = { seedBooks, enrichInvoices, profitPerJob, booksSummary };
