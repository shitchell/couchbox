// One sheet over the page, used for settings, choosing who to sabotage, and "are you sure?".
// A modal is a function of the latest view, so it updates live and closes itself (by returning null) when it no longer applies.
// It returns {title, note, buttons, cancel, onCancel, keep, live, kind, focus}; buttons can be any elements, or null.
// cancel: another word for Close or Back. kind: a class for the sheet: "long" fills the screen, and what's in .rows scrolls.
// focus: what gets it at first, instead of the first button.
// live(view) is for sheets that keep up by themselves: called instead of redrawing, unless it returns false.
var modal = null;
var modalBack = null; // the sheet this one was opened from, to go back to where it was: {render, top, at: the button that was tapped}
var modalLang = ''; // the language it was drawn in
var modalView = {};
var modalFocus = null;
var modalLive = null; // the open sheet's live()
var modalKeeps = false; // it holds something being typed, so don't redraw it
function openModal(render, back) {
  if (lock.on()) return; // see play-lock.js
  if (!modal) modalFocus = document.activeElement;
  modalBack = back ? { render: back, top: $('modal').scrollTop, at: modal ? focusedAt() : -1 } : null;
  modal = render;
  var content = drawModal();
  $('modal').scrollTop = 0;
  if (!content) return;
  if (content.kind === 'long') (content.focus || $('modal').firstChild).focus();
  else ($('modal').querySelector('button') || $('modal').firstChild).focus();
}
function goBack() {
  var to = modalBack,
    all;
  openModal(to.render);
  $('modal').scrollTop = to.top;
  all = $('modal').querySelectorAll(CAN);
  if (all[to.at]) all[to.at].focus();
}
var CAN = 'button, input';
function focusedAt() {
  return [].indexOf.call($('modal').querySelectorAll(CAN), document.activeElement);
}
function closeModal() {
  modal = null;
  drawModal();
  // The page may have been drawn again meanwhile. Then it's the button with the same id.
  if (modalFocus && !document.body.contains(modalFocus)) modalFocus = modalFocus.id && $(modalFocus.id);
  if (modalFocus) modalFocus.focus();
  modalFocus = null;
}
function updateModal(view) {
  modalView = view;
  if (!modal) return;
  if (modalLang !== lang || !(modalLive ? modalLive(view) : modalKeeps)) drawModal();
}
function drawModal() {
  var focused = focusedAt(),
    top = $('modal').scrollTop,
    box = clear($('modal')),
    content = modal && modal(modalView),
    sheet;
  if (!content) modal = null;
  modalKeeps = !!content && !!content.keep;
  modalLive = content && content.live;
  modalLang = lang;
  box.style.display = content ? 'block' : 'none';
  box.className = (content && content.kind) || '';
  document.documentElement.classList.toggle('covered', !!content);
  if (!content) return;
  sheet = put(
    el('div', 'sheet' + (content.kind ? ' ' + content.kind : '')),
    el('h1', '', content.title),
    content.note ? el('p', '', content.note) : null
  );
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.tabIndex = -1;
  sheet.setAttribute('aria-label', content.title);
  content.buttons.forEach(function (b) {
    put(sheet, b);
  });
  put(
    sheet,
    modalBack
      ? btn('ghost', content.cancel || T('Back'), goBack)
      : btn('ghost', content.cancel || T('Close'), function () {
          closeModal();
          if (content.onCancel) content.onCancel();
        })
  );
  put(box, sheet);
  fitSheet();
  if (focused >= 0 && box.querySelectorAll(CAN)[focused]) box.querySelectorAll(CAN)[focused].focus();
  box.scrollTop = top; // the focus may be on a button that was tapped long ago, and the browser goes there
  return content;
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
// ask(view) returns {title, note, yes}, or null to close. back: the sheet it's asked from, which is there again after either answer
function confirmModal(ask, onYes, back) {
  openModal(function (v) {
    var a = ask(v),
      yes;
    if (!a) return null;
    yes = btn('danger', a.yes, function () {
      if (modalBack) goBack();
      else closeModal();
      onYes();
    });
    return { title: a.title, note: a.note, buttons: [yes], cancel: T('Cancel') };
  }, back);
}
$('modal').addEventListener('click', function (e) {
  if (e.target === $('modal')) closeModal();
});
document.addEventListener('keydown', function (e) {
  if (modal && e.key === 'Escape') closeModal();
});
