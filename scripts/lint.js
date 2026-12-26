const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
function walk(dir, out=[]) {
  for (const e of fs.readdirSync(dir, {withFileTypes:true})) {
    if (['.git','node_modules','dist','evidence'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}
for (const file of walk(process.cwd())) execFileSync(process.execPath, ['--check', file], {stdio:'inherit'});
console.log('lint ok');
