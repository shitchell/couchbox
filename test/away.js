// People who have left: dimmed for a few minutes, then no longer listed, but nothing of theirs is lost.
const { assert } = require('./helpers'),
  { dir, open } = require('./pretend-room'),
  fs = require('fs'),
  path = require('path');
const MINUTE = 60000,
  listed = c => c.view.chips.map(x => x.name.split('  ')[0] + (x.off ? ' (away)' : '')).join(', ');
{
  const r = open('AWAY'),
    tv = r.tv(),
    ann = r.join('Ann'),
    bob = r.join('Bob');
  bob.say({ t: 'fav', game: 'maze', on: true });
  bob.leave();
  r.wait(20000);
  assert.equal(listed(tv), 'Ann, Bob (away)', 'dimmed at first, in the lobby');
  ann.say({ t: 'menu' });
  r.wait();
  assert.equal(listed(tv), 'Ann, Bob (away)', 'and in the menu');
  const fans = () => tv.view.menu.find(g => g.id === 'maze').fans.length;
  assert.equal(fans(), 1);
  r.wait(5 * MINUTE);
  assert.equal(listed(tv), 'Ann', 'still there after five minutes');
  assert.equal(fans(), 0, 'their heart stayed');
  assert.equal(ann.view.kick.length, 0, 'the host can still remove somebody nobody sees');
  assert(!JSON.stringify(ann.view.settings).includes('Bob'), 'still in the host’s settings');
  // everything is there when they come back
  const { id, bank, color } = r.p('Bob'),
    back = r.join('', { me: bob.me });
  r.wait();
  assert.equal(listed(tv), 'Ann, Bob');
  assert.deepEqual([r.p('Bob').id, r.p('Bob').bank, r.p('Bob').color], [id, bank, color]);
  assert.equal(fans(), 1);

  // Two phones of one person: leaving with one isn't leaving.
  const second = r.join('', { me: back.me });
  second.leave();
  r.wait(6 * MINUTE);
  assert.equal(listed(tv), 'Ann, Bob', 'hidden although a phone is still here');

  // Somebody who leaves in the middle of a game is listed until it's over: they have a score in it.
  ann.say({ t: 'start', game: 'trivia' });
  back.leave();
  r.wait(6 * MINUTE);
  r.skipTo(ann, s => s.screen === 'final');
  r.wait();
  assert.equal(tv.view.rows.length, 2, 'a player is missing from the results');
  ann.say({ t: 'menu' });
  r.wait();
  assert.equal(listed(tv), 'Ann');
}
// A room that was closed for two days: nobody from back then, not even those who were there until the end.
{
  const r = open('DAYS');
  r.join('Ann');
  r.join('Bob').leave();
  r.wait(20000);
  r.wait(2 * 24 * 60 * MINUTE);
  const then = new Date(Date.now() - 2 * 24 * 60 * MINUTE);
  fs.utimesSync(path.join(dir, 'DAYS.json'), then, then);
  const later = open('DAYS'),
    tv = later.tv(),
    cy = later.join('Cy');
  later.wait();
  assert.equal(listed(tv), 'Cy', 'people from two days ago came back');
  assert(later.p('Ann') && later.p('Bob'), 'their seats are gone');
  cy.leave();
}
// A stranger who types the name of somebody who's away never becomes them. At home that's how you come back on a new phone.
{
  const r = open('NAME'),
    mom = r.join('Mom', { net: '192.0.2.1' }),
    kid = r.join('Kid', { net: '192.0.2.1' });
  const { id, token } = r.p('Mom');
  mom.leave();
  r.wait(20000);
  assert.equal(r.join('mom', { net: '203.0.113.5' }).error, 'Somebody already has that name', 'she’s only just left');
  r.wait(6 * MINUTE);
  const eve = r.join('mom', { net: '203.0.113.5' });
  r.wait();
  assert.equal(eve.error, undefined);
  assert(eve.me.id !== id && eve.me.token !== token, 'got Mom’s key');
  assert(!JSON.stringify(eve.got).includes(token), 'Mom’s key was sent to a stranger');
  assert.equal(eve.view.settings.room, null, 'became the host');
  assert(kid.view.settings.room, 'the one who’s here should be host');
  // Mom comes back as herself, with everything, under a name that's free.
  const back = r.join('', { me: mom.me, net: '192.0.2.1' });
  r.wait();
  assert.deepEqual([back.me.id, back.me.token], [id, token]);
  assert(back.view.settings.room, 'she isn’t the host any more');
  assert.equal(r.state().players.filter(p => p.name.toLowerCase() === 'mom').length, 1, 'two people with one name');

  const home = open('HOME'),
    ann = home.join('Ann', { net: 'lan' });
  ann.leave();
  home.wait(20000);
  assert.equal(home.join('ann', { net: 'lan' }).me.id, ann.me.id, 'at home your name is enough');
}
console.log('PASS');
