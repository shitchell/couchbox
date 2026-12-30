// The points in the bar, and the sheet that opens from them for betting (games/bets.js on the server). It never opens by itself.
var bet = null; // what this player can bet on now: v.bet
var sheet = null; // the one opened most recently: {id: the bet it's for, secs, todo, mine, changing, closed}
var bettingOn = {}; // the draft: {id, who, amt}. Only on this phone, and it survives closing the sheet
var todoNow = '';

function commas(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
}
// Is there something to do on the page, and is it new? Anything else, such as "Locked in!", can stay covered.
function todoOf(v) {
  var kinds = [
    'input',
    'draw',
    'options',
    'map',
    'locate',
    'stick',
    'swipe',
    'sling',
    'paper',
    'poker',
    'picks',
  ].filter(function (k) {
    if (k === 'paper') return v.paper && sheetAsks(v.sheet);
    return k === 'poker' ? v.poker && (v.poker.turn || v.poker.draw) : v[k];
  });
  return kinds.length ? kinds.join() + ' ' + (v.title || '') : '';
}
function drawPoints(v) {
  var b = $('score');
  bet = v.bet || null;
  $('points').textContent = v.me ? v.score : '';
  b.style.display = v.me ? '' : 'none';
  b.disabled = !bet;
  b.className = 'tag' + (!bet ? '' : bet.mine ? ' open placed' : ' open');
  b.setAttribute(
    'aria-label',
    bet ? T('{n} points. Place a bet', { n: v.score }) : T('{n} points', { n: v.me ? v.score : 0 })
  );
  todoNow = todoOf(v);
  // Something to do turned up under the sheet: get out of its way. The draft is kept.
  if (modal === betSheet && !sheet.closed && bet && bet.id === sheet.id && todoNow && todoNow !== sheet.todo) {
    closeModal();
    ignoreTaps();
  }
}
function openBets() {
  if (!bet) return;
  sheet = { id: bet.id, secs: bet.closedSecs, todo: todoNow };
  openModal(betSheet);
}
// Called for every redraw. In between, live() changes only what has to, or somebody would lose the slider.
function betSheet(v) {
  var b = v.bet;
  if (sheet.closed || !b || b.id !== sheet.id) return bettingClosed();
  sheet.mine = b.mine && b.mine.text;
  if (b.mine && !sheet.changing) {
    return {
      title: b.mine.text,
      note: T('Could win {n}', { n: commas(b.mine.amt * (b.odds - 1)) }),
      buttons: [
        btn('', T('Change bet'), function () {
          bettingOn = { id: b.id, who: b.mine.who, amt: b.mine.amt };
          sheet.changing = true;
          drawModal();
        }),
      ],
      live: function (now) {
        return same(now, b);
      },
    };
  }
  return betForm(b);
}
function same(v, b) {
  return !!v.bet && v.bet.id === b.id && JSON.stringify(v.bet.mine) === JSON.stringify(b.mine);
}
function bettingClosed() {
  var mine = sheet;
  if (!mine.closed) {
    mine.closed = true;
    setTimeout(function () {
      if (modal !== betSheet || sheet !== mine) return;
      closeModal();
      ignoreTaps();
    }, mine.secs * 1000);
  }
  return {
    title: T('Betting is closed'),
    note: mine.mine, // that one counts
    buttons: [],
    live: function () {
      return true;
    },
  };
}
function betForm(b) {
  var people = el('div', 'picks'),
    amount = el('input'),
    stake = el('div', 'stake'),
    place;
  if (bettingOn.id !== b.id) bettingOn = { id: b.id, who: null, amt: b.start };
  // One button each. Whoever leaves stays where they were, but can't be chosen, so nothing moves under a thumb.
  function choose(id) {
    bettingOn.who = id;
    [].forEach.call(people.children, function (e) {
      var on = e.who === id;
      e.className = 'ghost' + (on ? ' on' : '');
      e.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    place.disabled = !id;
  }
  function showPeople(list) {
    var here = {};
    [].forEach.call(people.children, function (e) {
      here[e.who] = e;
      e.disabled = true;
    });
    list.forEach(function (p) {
      var e = here[p.id];
      if (!e) {
        e = btn('ghost', p.name, function () {
          choose(p.id);
        });
        e.who = p.id;
        put(people, e);
      }
      e.disabled = false;
      here[p.id] = 0;
    });
    choose(
      list.some(function (p) {
        return p.id === bettingOn.who;
      })
        ? bettingOn.who
        : null
    );
  }
  function showStake() {
    bettingOn.amt = +amount.value;
    stake.firstChild.textContent = commas(bettingOn.amt);
    stake.lastChild.textContent = T('Could win {n}', { n: commas(bettingOn.amt * (b.odds - 1)) });
  }
  function limits(x) {
    amount.min = x.min;
    amount.max = x.max;
    amount.step = x.step;
    amount.disabled = x.min >= x.max;
  }
  people.setAttribute('role', 'group');
  people.setAttribute('aria-label', b.title);
  amount.type = 'range';
  amount.setAttribute('aria-label', T('Bet size'));
  limits(b);
  amount.value = bettingOn.amt;
  amount.oninput = showStake;
  put(stake, el('b'), el('span'));
  place = btn('', T('Place bet'), function () {
    if (!net.send({ t: 'bet', id: b.id, who: bettingOn.who, amt: bettingOn.amt })) return;
    if (!sheet.changing) return; // what's next comes with the next view
    sheet.changing = false;
    drawModal();
  });
  showPeople(b.who);
  showStake();
  return {
    title: b.title,
    note: b.note,
    buttons: [people, amount, stake, place],
    live: function (v) {
      if (!same(v, b)) {
        sheet.changing = false; // placed, or on this player's other phone
        return false;
      }
      showPeople(v.bet.who);
      if (v.bet.max !== b.max || v.bet.min !== b.min) {
        b = v.bet;
        limits(b);
        showStake();
      }
      return true;
    },
  };
}
// The server says a bet came too late.
function betWasLate() {
  if (modal !== betSheet) return toast(T('Betting is closed'), 'bad');
  if (sheet.closed) return;
  bettingClosed();
  drawModal();
}
$('score').onclick = openBets;
$('score').insertBefore(icon('dice'), $('points'));
