// One sheet over the page, used for settings, choosing who to sabotage, and "are you sure?".
// A modal is a function of the latest view, so it updates live and closes itself (by returning null) when it no longer applies.
// It returns {title, note, buttons, cancel, onCancel, keep, live}; buttons can be any elements, or null.
// live(view) is for sheets that keep up by themselves: called instead of redrawing, unless it returns false.
var modal = null;
var modalBack = null; // the sheet this one was opened from, to go back to
var modalLang = ''; // the language it was drawn in
var modalView = {};
var modalFocus = null;
var modalLive = null; // the open sheet's live()
var modalKeeps = false; // it holds something being typed, so don't redraw it
function openModal(render, back) {
  if (lock.on()) return; // see play-lock.js
  if (!modal) modalFocus = document.activeElement;
  modal = render;
  modalBack = back || null;
  drawModal();
  $('modal').scrollTop = 0;
  var first = $('modal').querySelector('button');
  if (first) first.focus();
}
function closeModal() {
  modal = null;
  drawModal();
  if (modalFocus && document.body.contains(modalFocus)) modalFocus.focus();
  modalFocus = null;
}
function updateModal(view) {
  modalView = view;
  if (!modal) return;
  if (modalLang !== lang || !(modalLive ? modalLive(view) : modalKeeps)) drawModal();
}
function drawModal() {
  var can = 'button, input',
    focused = [].indexOf.call($('modal').querySelectorAll(can), document.activeElement),
    box = clear($('modal')),
    content = modal && modal(modalView),
    sheet;
  if (!content) modal = null;
  modalKeeps = !!content && !!content.keep;
  modalLive = content && content.live;
  modalLang = lang;
  box.style.display = content ? 'block' : 'none';
  document.documentElement.classList.toggle('covered', !!content);
  if (!content) return;
  sheet = put(el('div', 'sheet'), el('h1', '', content.title), content.note ? el('p', '', content.note) : null);
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', content.title);
  content.buttons.forEach(function (b) {
    put(sheet, b);
  });
  put(
    sheet,
    modalBack
      ? btn('ghost', T('Back'), function () {
          openModal(modalBack);
        })
      : btn('ghost', content.cancel || T('Close'), function () {
          closeModal();
          if (content.onCancel) content.onCancel();
        })
  );
  put(box, sheet);
  if (focused >= 0 && box.querySelectorAll(can)[focused]) box.querySelectorAll(can)[focused].focus();
}
// After a sheet closed by itself: a tap that was meant for it mustn't land on what's below.
var tapsFrom = 0;
function ignoreTaps() {
  tapsFrom = Date.now() + 400;
}
['pointerdown', 'touchstart', 'mousedown', 'click'].forEach(function (type) {
  document.addEventListener(
    type,
    function (e) {
      if (Date.now() >= tapsFrom) return;
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
    },
    { capture: true, passive: false }
  );
});
// ask(view) returns {title, note, yes}, or null to close
function confirmModal(ask, onYes) {
  openModal(function (v) {
    var a = ask(v),
      yes;
    if (!a) return null;
    yes = btn('danger', a.yes, function () {
      closeModal();
      onYes();
    });
    return { title: a.title, note: a.note, buttons: [yes], cancel: T('Cancel') };
  });
}
$('modal').addEventListener('click', function (e) {
  if (e.target === $('modal')) closeModal();
});
document.addEventListener('keydown', function (e) {
  if (modal && e.key === 'Escape') closeModal();
});
