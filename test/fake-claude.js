#!/usr/bin/env node
// Stands in for the claude program in bots-words.js. FAKE_CLAUDE says how it behaves, and FAKE_LOG is where it writes what it got.
const fs = require('fs');
let input = '';
process.stdin.on('data', d => (input += d));
process.stdin.on('end', () => {
  const how = process.env.FAKE_CLAUDE,
    { content } = JSON.parse(input).message,
    prompt = content.find(x => x.type === 'text').text,
    key = Object.keys(process.env).filter(k => /^(ANTHROPIC_API_KEY|CLAUDECODE)$/.test(k)),
    got = { pid: process.pid, prompt, key, args: process.argv.slice(2), image: content.some(x => x.type === 'image') };
  fs.appendFileSync(process.env.FAKE_LOG, JSON.stringify(got) + '\n');
  const say = (result, more) =>
    console.log(
      JSON.stringify({ type: 'system' }) +
        '\n' +
        JSON.stringify({
          type: 'result',
          result,
          usage: { input_tokens: 700, output_tokens: 20 },
          total_cost_usd: 0.001,
          ...more,
        })
    );
  if (how === 'silent') return setInterval(() => {}, 1000);
  if (how === 'crash') process.exit(3);
  if (how === 'garbage') return console.log('Segmentation fault {"type":"result" oh no');
  if (how === 'error') return say('Not logged in', { is_error: true });
  if (how === 'long') return say('ha'.repeat(200));
  say(/its number/.test(prompt) ? '1' : [1, 2, 3].map(i => `Claude joke ${process.pid} ${i}`).join('\n'));
});
