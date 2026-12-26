// One sheet over the page, used for settings, choosing who to sabotage, and "are you sure?".
// A modal is a function of the latest view, so it updates live and closes itself (by returning null) when it no longer applies.
// It returns {title, note, buttons, cancel, keep}; buttons can be any elements.
var modal = null;
var modalView = {};
var modalFocus = null;
var modalKeeps = false; // it holds something being typed, so don't redraw it
function openModal(render) {
  modalFocus = document.activeElement;
  modal = render;
  drawModal();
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
  if (modal && !modalKeeps) drawModal();
}
function drawModal() {
  var focused = [].indexOf.call($('modal').querySelectorAll('button'), document.activeElement),
    box = clear($('modal')),
    content = modal && modal(modalView),
    sheet;
  if (!content) modal = null;
  modalKeeps = !!content && !!content.keep;
  box.style.display = content ? 'block' : 'none';
  if (!content) return;
  sheet = put(el('div', 'sheet'), el('h1', '', content.title), content.note ? el('p', '', content.note) : null);
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', content.title);
  content.buttons.forEach(function (b) {
    put(sheet, b);
  });
  put(box, put(sheet, btn('ghost', content.cancel || 'Close', closeModal)));
  if (focused >= 0 && box.querySelectorAll('button')[focused]) box.querySelectorAll('button')[focused].focus();
}
// ask: {title, note, yes}
function confirmModal(ask, onYes) {
  openModal(function () {
    var yes = btn('danger', ask.yes, function () {
      closeModal();
      onYes();
    });
    return { title: ask.title, note: ask.note, buttons: [yes], cancel: 'Cancel' };
  });
}
$('modal').addEventListener('click', function (e) {
  if (e.target === $('modal')) closeModal();
});
document.addEventListener('keydown', function (e) {
  if (modal && e.key === 'Escape') closeModal();
});
