// run.js loads this into every test, and into the servers, bots and browsers it starts (node --require).
//   SEED=n       Math.random() gives the same numbers again. What depends on the order in which things arrive can still differ.
//   STALLS=1     our servers stand still now and then, for 0.2 to 0.8 s, as on a computer with too much to do
//   SLOW=6       pages get that much less of the processor
// STALLS and SLOW are what "npm test -- repeat" uses.
const cp = require('child_process'),
  path = require('path'),
  { isMainThread } = require('worker_threads');
// Not in a thread, such as the watchdog's, which has little memory
const { SEED, STALLS, SLOW } = isMainThread ? process.env : {};
const chance = Math.random;
if (SEED) {
  let x = +SEED | 0;
  // mulberry32
  Math.random = () => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
if (STALLS) {
  const { spawn } = cp;
  cp.spawn = (...a) => {
    const p = spawn(...a);
    if (!(a[1] || []).includes('server.js')) return p;
    const on = () => p.exitCode === null && p.signalCode === null;
    (function run() {
      setTimeout(
        () => {
          if (!on()) return;
          p.kill('SIGSTOP');
          setTimeout(
            () => {
              if (on()) p.kill('SIGCONT');
              run();
            },
            200 + chance() * 600
          ).unref();
        },
        100 + chance() * 400
      ).unref();
    })();
    process.on('exit', () => on() && p.kill('SIGCONT')); // or it couldn't end
    return p;
  };
}
if (SLOW && path.dirname(process.argv[1] || '') === __dirname) {
  const { chromium } = require('playwright-core'),
    slow = context =>
      context.on('page', async page => {
        try {
          const cdp = await context.newCDPSession(page);
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: +SLOW });
        } catch {
          // it's closed already
        }
      });
  const { launch } = Object.getPrototypeOf(chromium);
  chromium.launch = async function (...a) {
    const browser = await launch.apply(this, a),
      { newContext } = browser;
    browser.newContext = async function (...b) {
      const context = await newContext.apply(this, b);
      slow(context);
      return context;
    };
    return browser;
  };
}
