import json,time,urllib.request
base='https://taigtsp.duckdns.org/taig-now'
def call(p,m='GET',t=None,b=None):
 req=urllib.request.Request(base+p,method=m,data=json.dumps(b).encode() if b else None,headers={'Content-Type':'application/json','Connection':'close',**( {'Authorization':'Bearer '+t} if t else {})})
 for attempt in range(5):
  try:
   with urllib.request.urlopen(req) as r:return json.load(r)
  except Exception:
   if attempt==4:raise
   time.sleep(1)
tee=call('/api/login','POST',b={'email':'tee@taig.local','password':'tee-demo-only'});sales=call('/api/login','POST',b={'email':'sales@taig.local','password':'sales-demo-only'});tok=tee['token']
def customer(name):
 cs=call('/api/modules/taig-books/customers',t=tok)['customers'];c=next((x for x in cs if x['name']==name),None)
 return c or call('/api/modules/taig-books/customers','POST',tok,{'name':name,'business':'TAIG ITS'})['customer']
def job(cust,title,status):
 js=call('/api/modules/taig-books/jobs',t=tok)['jobs'];j=next((x for x in js if x['title']==title),None)
 return j or call('/api/modules/taig-books/jobs','POST',tok,{'customerId':cust['id'],'title':title,'status':status,'business':'TAIG ITS'})['job']
mit=customer('Mitchel / JGBodyshop');mj=job(mit,'Business cards — white/blue-wave, spray gun, English/Espanol back; swap real WhatsApp QR before print','awaiting-payment-print-next-week')
invs=call('/api/modules/taig-books/invoices',t=tok)['invoices']
if not any(i['number']=='MITCHEL-CARDS-70' for i in invs):
 call('/api/modules/taig-books/invoices','POST',tok,{'customerId':mit['id'],'jobId':mj['id'],'number':'MITCHEL-CARDS-70','amount':70,'dueAt':'2027-01-02'})
 call('/api/modules/taig-books/expenses','POST',tok,{'jobId':mj['id'],'vendor':'AIM Printing (expected, not ordered)','category':'expected-printing','amount':50})
job(mit,'Next services after cards: website, before-after marketing, automated intake/pricing/parts, body-man service; soccer league promo plan if he pays','planned-after-payment')
ops=customer('TAIG Operations');oj=job(ops,'Monthly business subscriptions / overhead','monthly-recurring')
subs=[('ChatGPT',20,'ai-subscription'),('Google One AI Pro 5TB',19.99,'ai-storage-subscription'),('DigitalOcean Droplet / Drippy',17.44,'hosting-subscription'),('Cursor (verify current status)',20,'dev-subscription-verify'),('Replit (verify current status; was suspended Oct)',20,'dev-subscription-verify')]
exps=call('/api/modules/taig-books/expenses',t=tok)['expenses'];existing={e['vendor'] for e in exps if e['jobId']==oj['id']}
for vendor,amount,cat in subs:
 if vendor not in existing:call('/api/modules/taig-books/expenses','POST',tok,{'jobId':oj['id'],'vendor':vendor,'category':cat,'amount':amount,'receiptLabel':vendor+' monthly subscription record'})
for title,subject,body,note in [
('Mitchel record — JGBodyshop cards and next services','Mitchel / JGBodyshop good record','Mitchel / JGBodyshop — Jacksonville body shop. WhatsApp preferred. No private phone/email in public staging.\n\n$70 agreed cards next week, expected AIM cost $50, profit $20. White/blue-wave JMitchel spray gun, English/Espanol back only, swap real WhatsApp QR before print. Next: website, before-after marketing, automated intake/pricing/parts, body-man service, soccer league promo if he pays.','Good record approved; persistence tomorrow'),
('Monthly business subscriptions record','TAIG monthly subscription expenses','Monthly business subscriptions added via API.\n\nConfirmed current: ChatGPT $20/mo, Google One AI Pro 5TB $19.99/mo, DigitalOcean Droplet/Drippy $17.44/mo. Confirmed subtotal $57.43/mo.\n\nVerify current status: Cursor $20/mo and Replit $20/mo from Oct inventory; Replit was suspended Oct. If both still active, total $97.43/mo.\n\nMuse: no paid subscription on record. Persistence tomorrow; staging in-memory tonight.','Subscriptions record approved; verify Cursor/Replit status')]:
 reqs=call('/api/requests?q='+urllib.parse.quote(title),t=tok)['requests']
 if not reqs:
  r=call('/api/requests','POST',sales['token'],{'business':'TAIG ITS','title':title,'recipient':'internal-record','subject':subject,'body':body})['request']
  d=call(f"/api/requests/{r['id']}/decide",'POST',tok,{'decision':'approve','note':note});print(title,d['decision']['stamp'],d['nextAction']['title'])
s=call('/api/modules/taig-books/summary',t=tok)['summary']
print(json.dumps({'whoOwesMitchel':[x for x in s['whoOwes'] if 'Mitchel' in x['customerName']],'opsExpenseCents':[x['expenseCents'] for x in s['profitPerJob'] if x['customerName']=='TAIG Operations'],'expensesTotalCents':s['expenseCents'],'counts':s['counts']},indent=2))
