/* Runs every code step through the in-browser engine and compares the output
   with the lesson's expected result. With --write it also records the failing
   steps so the build can show them without a Run button instead of shipping a
   Run button that errors. */
import fs from "node:fs";
import { LESSONS } from '../src/content/lessons.mjs';
import { run } from '../site/assets/js/orca-lang.js';
let ok = 0, bad = [], err = 0, failIdx = [];
for (const l of LESSONS) {
  l.steps.forEach((s, i) => {
    if (s.kind !== 'code') return;
    const want = (s.expect || []).join('\n').trim();
    // A step whose code is only comments and whose expected output is empty has
    // nothing to run: it is a prompt for the learner, not a failing step.
    const body = String(s.code).split('\n').filter((x) => x.trim() && !/^\s*#/.test(x)).join('');
    if (!body && !want) { ok++; return; }
    let r;
    try { r = run(s.code); } catch (e) { bad.push([l.id, 'THROW ' + e.message]); err++; failIdx.push([l.id, i]); return; }
    if (!r.ok) {
      /* A lesson that teaches a compiler error expects that error as its
         output, so a matching message counts as the step working. */
      const line = `error[${r.error.code}]: ${r.error.message}`.trim();
      if (want && want.split('\n')[0].trim() === line) { ok++; return; }
      bad.push([l.id, 'ERR ' + r.error.code + ' ' + r.error.message, s.code.slice(0, 60)]); err++; failIdx.push([l.id, i]); return;
    }
    const got = (r.out || []).join('\n').trim();
    if (got === want) ok++; else { bad.push([l.id, 'DIFF', 'want: ' + want.slice(0, 90), 'got: ' + got.slice(0, 90)]); failIdx.push([l.id, i]); }
  });
}
console.log('pass', ok, 'fail', bad.length, '(errors', err, ')');
if (process.argv.includes('--write')) {
  fs.writeFileSync(new URL('./failing-steps.json', import.meta.url), JSON.stringify(failIdx));
  console.log('wrote', failIdx.length, 'failing steps');
} else {
  for (const b of bad.slice(0, 14)) console.log('-', b.join(' | '));
}
