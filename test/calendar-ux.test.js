const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'..','public','app.js'),'utf8');
test('calendar detail expands in place with read more arrow',()=>{assert.match(app,/toggleCalendarDetail/);assert.match(app,/Read more ▾/);assert.match(app,/Show less ▴/);assert.match(app,/cal-expand hidden/);assert.match(app,/event\.stopPropagation\(\);decideCalendar/);});
test('calendar detail friendly structure test data Printify',()=>{for(const phrase of ['Here is the deal','Why it needs your call','Where I found it','What your tap does','Next step','Retain product'])assert.ok(app.includes(phrase),phrase);});
