// Usage: node test/bots-bench.js <game> [skills, e.g. random,random,hard,hard] [games, default 12] [SPEED, default 6]
// Bots only, no bets: how often does each skill win, and with how many points? Not part of npm test.
// Moving games need a low SPEED (up to 4): the server moves things 30 times a real second, however fast its clock runs.
const { assert, run, startServer, TOWN, until } = require('./helpers'),
  connect = require('../bots/client'),
  startBots = require('../bots/bots');
const [id, skills = 'random,random,normal,normal', count = 12, SPEED = 6] = process.argv.slice(2),
  AT_ONCE = 6;
run(async cleanup => {
  const server = await startServer({ SPEED, BETS: '0' });
  cleanup.push(server.stop);
  const { url } = server,
    total = {};
  let left = +count;
  async function table() {
    const code = await server.openRoom();
    // Somebody has to be host, and sits out.
    const host = connect({
      url,
      code,
      name: 'Host',
      on: {
        view(m) {
          const go = (m.v.buttons || []).find(x => x.send && x.send.a && x.send.a.go);
          if (go) host.send(go.send);
        },
      },
    });
    await until(() => host.me, 'the host');
    if (id === 'pin') host.send(TOWN); // before a bot becomes the one to be asked
    host.send({ t: 'sit' });
    const skillOf = {},
      groups = [];
    for (const skill of skills.split(',')) {
      const g = startBots({ url, code, n: 1, skill, speed: +SPEED });
      groups.push(g);
      const [p] = g.players;
      await until(() => p.client.me, 'a bot');
      skillOf[p.client.name] = skill;
    }
    while (left-- > 0) {
      host.send({ t: 'start', game: id });
      await until(() => server.state(code).screen === 'game', 'the start');
      await until(() => server.state(code).screen !== 'game', 'the end', 600000);
      const rows = server.state(code).players.filter(p => skillOf[p.name]),
        best = Math.max(...rows.map(p => p.score)),
        winners = rows.filter(p => p.score === best);
      for (const p of rows) {
        const t = (total[skillOf[p.name]] = total[skillOf[p.name]] || { played: 0, wins: 0, points: 0 });
        t.played++;
        t.points += p.score;
        if (p.score === best) t.wins += 1 / winners.length;
      }
    }
    groups.forEach(g => g.stop());
    host.close();
  }
  // Rooms are opened one after another, since openRoom looks for the new one.
  const tables = [];
  for (let i = 0; i < Math.min(AT_ONCE, +count); i++) {
    const before = server.codes().length;
    tables.push(table());
    await until(() => server.codes().length > before, 'a room');
    await new Promise(r => setTimeout(r, 100));
  }
  await Promise.all(tables);
  assert(!server.log().includes('!!'), server.log());
  const size = skills.split(',').length;
  console.log(`${id}: ${count} games of ${size}, so an average player wins ${(100 / size).toFixed(0)}%`);
  for (const [skill, t] of Object.entries(total))
    console.log(
      `  ${skill.padEnd(7)} wins ${((100 * t.wins) / t.played).toFixed(0)}% each, ${Math.round(t.points / t.played)} points a game`
    );
}, 1200);
