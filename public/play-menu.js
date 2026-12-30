// The menu that opens from your name in the bar: everything about you and this phone, in one place. It isn't
// a sheet (modal.js), but it opens those.
var menuItems = []; // what's in it now: {label, sub, send, open, confirm}
var menuOpen = false;

function itemsOf(v) {
  if (!v.you) return [];
  return [
    { label: T('Change my name, icon or color'), open: openProfile },
    {
      label: T('Where I\u2019m from'),
      sub: v.you.from,
      open: openFrom,
    },
    v.you.sit, // Sit out, Leave game or Jump in
    {
      label: T('Child lock'),
      sub: T('For when a small child holds this phone'),
      open: function () {
        openModal(lockModal);
      },
    },
    { label: T('History'), open: openHistory },
    {
      label: T('Settings'),
      open: function () {
        openModal(settingsModal);
      },
    },
    // Last and behind a line, well away from Leave game.
    {
      label: T('Leave this room'),
      apart: true,
      open: function () {
        confirmModal(function () {
          return {
            title: T('Leave this room?'),
            note: T('Your points and history stay with you.'),
            yes: T('Leave'),
          };
        }, leaveRoom);
      },
    },
  ];
}
function chooseItem(x) {
  closeMenu();
  if (x.confirm) confirmFirst(x);
  else if (x.send) net.send(x.send);
  else x.open();
}
function labelsOf(items) {
  return items
    .map(function (x) {
      return x.label;
    })
    .join('\n');
}
// With every view. If something else would be under a thumb than a moment ago, such as Leave game for Sit out, it closes.
function updateMenu(v) {
  var before = labelsOf(menuItems);
  menuItems = itemsOf(v);
  if (!menuOpen) return;
  if (labelsOf(menuItems) !== before) {
    closeMenu();
    ignoreTaps();
    return;
  }
  // Our guess of where you're from can come in late.
  menuButtons().forEach(function (b, i) {
    b.lastChild.textContent = menuItems[i].sub || '';
  });
}
function menuButtons() {
  return [].slice.call($('menu').querySelectorAll('button'));
}
function openMenu() {
  var list = el('div', 'menu'),
    site = document.documentElement.getAttribute('data-site'); // SITE_LABEL (server.js)
  if (lock.on()) return;
  if (modal) return closeModal(); // a tap next to a sheet closes it, on the bar too
  if (!menuItems.length) return;
  menuOpen = true;
  list.setAttribute('role', 'menu');
  list.setAttribute('aria-label', $('me').getAttribute('aria-label'));
  if (site) put(list, el('p', 'site', site));
  menuItems.forEach(function (x, i) {
    var b = btn('', x.label, function () {
      chooseItem(menuItems[i]); // as it is by then
    });
    put(b, el('small', '', x.sub || ''));
    b.setAttribute('role', 'menuitem');
    b.tabIndex = -1; // the arrows go from one to the next
    if (x.apart) put(list, el('hr'));
    put(list, b);
  });
  put($('menu'), list);
  showMenu();
  sizeMenu();
  menuButtons()[0].focus();
}
function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  clear($('menu'));
  showMenu();
  $('me').focus(); // and what opens next goes back there too
}
function showMenu() {
  $('menu').style.display = menuOpen ? 'block' : 'none';
  $('me').setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
  document.documentElement.classList.toggle('covered', menuOpen); // the page stays put
}
// On a phone that's sideways it can be taller than what's above the bar. Then it scrolls.
function sizeMenu() {
  if (!menuOpen) return;
  var bar = $('bar').getBoundingClientRect(),
    all = $('menu').getBoundingClientRect(),
    list = $('menu').firstChild.style;
  list.top = typing ? bar.bottom + 'px' : ''; // the bar is at the top then
  list.bottom = typing ? '' : all.bottom - bar.top + 'px';
  list.maxHeight = (typing ? all.bottom - bar.bottom : bar.top) - GAP + 'px';
}
$('me').onclick = openMenu;
$('menu').onclick = function (e) {
  if (e.target === $('menu')) closeMenu(); // next to it. $('menu') is all of the screen, so nothing below gets that tap
};
document.addEventListener('keydown', function (e) {
  if (!menuOpen) return;
  var all = menuButtons(),
    at = all.indexOf(document.activeElement),
    to = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 }[e.key];
  if (e.key === 'Escape' || e.key === 'Tab') closeMenu();
  else if (to === undefined) return;
  else all[(to + all.length) % all.length].focus();
  e.preventDefault();
});
