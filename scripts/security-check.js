const fs = require('fs');
const path = require('path');
const bad = [/-----BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY-----/, /ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /AKIA[0-9A-Z]{16}/, /xox[baprs]-[A-Za-z0-9-]{10,}/];
function walk(dir, out=[]) {
  for (const e of fs.readdirSync(dir, {withFileTypes:true})) {
    if (['.git','node_modules','dist','evidence'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
let failed = false;
for (const file of walk(process.cwd())) {
  const text = fs.readFileSync(file, 'utf8');
  for (const re of bad) if (re.test(text)) { console.error('secret pattern in', file); failed = true; }
}
if (failed) process.exit(1);
console.log('security check ok: no secret patterns in repo');
