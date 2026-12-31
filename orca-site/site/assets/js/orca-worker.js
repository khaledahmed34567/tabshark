/* The sandbox. User code never runs on the page's thread: it runs here, in a
   worker with no DOM, no storage and no network, and the page kills the worker
   when the time limit is up. */
import { run, steps } from "/assets/js/orca-lang.js?v=11d78d60";

/* tell the page the engine is loaded, so a slow import is never mistaken for a hang */
self.postMessage({ ready: true });

self.onmessage = (e) => {
  const { id, src, how } = e.data || {};
  const started = Date.now();
  let result;
  try {
    result = how === "steps" ? steps(src, { max: 1500 }) : run(src, { reportTests: /^\s*test\s+"/m.test(src) });
  } catch (err) {
    result = { ok: false, out: [], error: { message: String(err && err.message ? err.message : err), line: null } };
  }
  result.ms = Date.now() - started;
  self.postMessage({ id, result });
};
