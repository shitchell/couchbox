// Player icons: white shapes on the player's color. "k" marks cut-outs, painted in that color. 24x24.
// Also read by room.js, to check that a chosen icon exists.
var AVATARS = {
  cat: '<path d="M4 4l5 3h6l5-3v9a8 7 0 0 1-16 0z"/><g class="k"><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><path d="M10.5 15.5h3L12 17z"/></g>',
  bunny:
    '<path d="M7 11C5 3 7 1 9 2s2 5 2 7h2c0-2 0-6 2-7s4 1 2 9a7 6 0 1 1-10 0z"/><g class="k"><circle cx="9.5" cy="14" r="1.3"/><circle cx="14.5" cy="14" r="1.3"/><path d="M11 17h2l-1 1.5z"/></g>',
  bear: '<circle cx="6" cy="7" r="3.5"/><circle cx="18" cy="7" r="3.5"/><circle cx="12" cy="13" r="8.5"/><g class="k"><circle cx="9" cy="11" r="1.3"/><circle cx="15" cy="11" r="1.3"/><ellipse cx="12" cy="16" rx="2.5" ry="1.8"/></g>',
  paw: '<ellipse cx="12" cy="16" rx="5.5" ry="4.5"/><ellipse cx="4.8" cy="11" rx="2.2" ry="2.8"/><ellipse cx="9" cy="6.5" rx="2.2" ry="3"/><ellipse cx="15" cy="6.5" rx="2.2" ry="3"/><ellipse cx="19.2" cy="11" rx="2.2" ry="2.8"/>',
  fish: '<path d="M2 12c4-7 12-7 15-1l5-4v10l-5-4c-3 6-11 6-15-1z"/><circle class="k" cx="7" cy="11" r="1.5"/>',
  owl: '<path d="M4 3l5 2h6l5-2v11a8 8 0 0 1-16 0z"/><g class="k"><circle cx="8.5" cy="10" r="2.8"/><circle cx="15.5" cy="10" r="2.8"/><path d="M10.8 14h2.4L12 16.5z"/></g><circle cx="8.5" cy="10" r="1.2"/><circle cx="15.5" cy="10" r="1.2"/>',
  ghost:
    '<path d="M4 21V11a8 8 0 0 1 16 0v10l-2.7-2-2.6 2L12 19l-2.7 2-2.6-2z"/><g class="k"><circle cx="9" cy="11" r="1.7"/><circle cx="15" cy="11" r="1.7"/></g>',
  robot:
    '<path d="M11 1h2v4h-2z"/><path d="M4 6h16v13H4z"/><path d="M1 10h2v5H1zM21 10h2v5h-2z"/><g class="k"><circle cx="9" cy="11" r="1.9"/><circle cx="15" cy="11" r="1.9"/><path d="M8 15h8v1.8H8z"/></g>',
  alien:
    '<path d="M12 2c6 0 9 4 9 9 0 6-5 11-9 11S3 17 3 11c0-5 3-9 9-9z"/><g class="k"><ellipse cx="8" cy="12" rx="2.8" ry="2" transform="rotate(35 8 12)"/><ellipse cx="16" cy="12" rx="2.8" ry="2" transform="rotate(-35 16 12)"/></g>',
  skull:
    '<path d="M12 2c6 0 9 4 9 9 0 3-1 5-3 6v4H6v-4c-2-1-3-3-3-6 0-5 3-9 9-9z"/><g class="k"><circle cx="8.3" cy="11.5" r="2.3"/><circle cx="15.7" cy="11.5" r="2.3"/><path d="M12 14l1.3 2.5h-2.6zM9.5 18.5h1.2V21H9.5zM13.3 18.5h1.2V21h-1.2z"/></g>',
  rocket:
    '<path d="M12 1c4 3 5 7 5 11l3 4v4l-5-2H9l-5 2v-4l3-4c0-4 1-8 5-11z"/><path d="M10 19h4l-2 4z"/><circle class="k" cx="12" cy="9" r="2"/>',
  ufo: '<path d="M7 10a5 5 0 0 1 10 0z"/><ellipse cx="12" cy="12.5" rx="11" ry="4"/><path d="M7 17l-2 4h2l2-4zM15 17l2 4h2l-2-4z"/><g class="k"><circle cx="6" cy="12.5" r="1.1"/><circle cx="12" cy="13.5" r="1.1"/><circle cx="18" cy="12.5" r="1.1"/></g>',
  crown: '<path d="M2 6l5 5 5-8 5 8 5-5-2 13H4z"/><path class="k" d="M5 16h14v1.5H5z"/>',
  star: '<path d="M12 1.5l3.2 6.8 7.3.9-5.4 5.1 1.4 7.3-6.5-3.6-6.5 3.6 1.4-7.3L1.5 9.2l7.3-.9z"/>',
  moon: '<path d="M15 2a10 10 0 1 0 7 14A9 9 0 0 1 15 2z"/>',
  sun: '<circle cx="12" cy="12" r="5.5"/><path d="M11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4z"/><path d="M11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4z" transform="rotate(45 12 12)"/>',
  bolt: '<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>',
  flame:
    '<path d="M12 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-3 1-5 3-7 0 2 1 3 2 3 1-3 0-6 2-10z"/><path class="k" d="M12 13c2 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z"/>',
  leaf: '<path d="M21 3C9 3 3 8 3 15l-1 6h2l1.5-4C16 20 21 13 21 3z"/><path class="k" d="M6 17C9 12 12 9 17 7c-4 3-7 6-9.5 10.5z"/>',
  flower:
    '<circle cx="12" cy="6" r="4.2"/><circle cx="17.7" cy="10.2" r="4.2"/><circle cx="15.5" cy="17" r="4.2"/><circle cx="8.5" cy="17" r="4.2"/><circle cx="6.3" cy="10.2" r="4.2"/><circle class="k" cx="12" cy="12" r="3"/>',
  tree: '<path d="M12 1l6 8h-3l5 7h-6.5v6h-3v-6H4l5-7H6z"/>',
  pizza:
    '<path d="M2 5c6-4 14-4 20 0L12 23z"/><g class="k"><circle cx="9" cy="9" r="1.8"/><circle cx="15" cy="9.5" r="1.8"/><circle cx="12" cy="15" r="1.6"/></g>',
  cone: '<circle cx="12" cy="7" r="6"/><path d="M6 14h12l-6 9z"/>',
  note: '<path d="M8 3l12-2v15a3.5 3 0 1 1-2.5-2.9V6L10.5 7.2V18.5A3.5 3 0 1 1 8 15.6z"/>',
  gem: '<path d="M6 3h12l5 6-11 13L1 9z"/><path class="k" d="M4.5 9.2h15v1.2h-15z"/>',
};
if (typeof module !== 'undefined') module.exports = AVATARS;
