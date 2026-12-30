// Small pictures for the rules on the TV: what goes in a 100 x 100 svg. S: a thick dark line around it. Used by name, as pic in a game's rules.
// PICTURES (pictures.js) can be used the same way.
var SIGNS = (function () {
  var S = ' stroke="#1b1b2f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"',
    N = S + ' fill="none"';
  function bubble(x, y, w, h, color) {
    return (
      '<path d="M' + (x + 10) + ' ' + y + 'h' + (w - 20) + 'q10 0 10 10v' + (h - 20) + 'q0 10-10 10h-' + (w - 38) +
      'l-12 14v-14q-16 0-16-10v-' + (h - 20) + 'q0-10 10-10z" fill="' + color + '"' + S + '/>'
    ); // prettier-ignore
  }
  function man(x, y, color) {
    return (
      '<path d="M' + (x - 17) + ' ' + (y + 38) + 'c0-26 34-26 34 0z" fill="' + color + '"' + S + '/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="12" fill="' + color + '"' + S + '/>'
    ); // prettier-ignore
  }
  function card(x, y, turn, inside) {
    return (
      '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ')"><rect x="-19" y="-27" width="38" height="54" rx="6" fill="#fff"' + S + '/>' +
      (inside || '') + '</g>'
    ); // prettier-ignore
  }
  // A player as on the TV: a ball with a face. mood: glad, cross or scared. look: where the eyes go, -1 to 1
  function ball(x, y, r, color, mood, look) {
    var k = r / 24,
      open = mood === 'scared' ? 8 : 6;
    function eye(at) {
      return '<ellipse cx="' + at + '" cy="-4" rx="' + open + '" ry="' + (open + 1.5) + '" fill="#fff"/><circle cx="' + (at + 3 * (look || 0)) + '" cy="-3" r="' + (mood === 'scared' ? 2.6 : 3.4) + '" fill="#1b1b2f"/>'; // prettier-ignore
    }
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><circle r="24" fill="' + color + '"' + S + '/>' + eye(-8) + eye(8) +
      { glad: '<path d="M-9 8c3 9 15 9 18 0z" fill="#fff"/>',
        cross: '<path d="M-17-15l12 5M17-15l-12 5M-7 12q7-6 14 0" ' + N + ' style="stroke-width:4"/>',
        scared: '<ellipse cy="12" rx="5" ry="6" fill="#1b1b2f"/>' }[mood] + '</g>'
    ); // prettier-ignore
  }
  // turn: of its barrel, 0 is to the right
  function tank(x, y, k, color, turn) {
    return (
      '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M0-4h30" transform="rotate(' + turn + ')" stroke="#1b1b2f" stroke-width="15" stroke-linecap="round"/><path d="M4-4h26" transform="rotate(' + turn + ')" stroke="#cbd0dc" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M-20 6a20 20 0 0 1 40 0z" fill="' + color + '"' + S + '/><rect x="-27" y="5" width="54" height="16" rx="8" fill="#4a4a57"' + S + '/><circle cx="-7" cy="-3" r="5" fill="#fff"/><circle cx="7" cy="-3" r="5" fill="#fff"/><circle cx="-6" cy="-3" r="2.5"/><circle cx="8" cy="-3" r="2.5"/></g>'
    ); // prettier-ignore
  }
  // One of Paper Army's pieces in coffee: a third of the ring around it is left
  function soaked(x, y) {
    return (
      '<circle cx="' + x + '" cy="' + y + '" r="14" fill="#fff"' + S + '/><circle cx="' + x + '" cy="' + y + '" r="5" fill="#2f9eff"/>' +
      '<path d="M' + x + ' ' + (y - 14) + 'a14 14 0 0 1 12.1 21" stroke="#d62f2f" stroke-width="7" fill="none"/>'
    ); // prettier-ignore
  }
  var sea = '<rect x="2" y="2" width="96" height="96" rx="14" fill="#2f9cc4"/>',
    sheet = '<path d="M20 10h60v80H20z" fill="#fff"' + S + '/>',
    pencil = '<g transform="rotate(45 60 40)"><path d="M50-4h20v62l-10 18-10-18z" fill="#ffd23f"' + S + '/><path d="M50 8h20" ' + N + '/></g>', // prettier-ignore
    heart =
      '<path d="M0 26C-24 8-30-2-26-14c4-11 20-12 26 0 6-12 22-11 26 0 4 12-2 22-26 40z" fill="#ff3b5c"' + S + '/>',
    back = '<path d="M-10-17h20v34h-20z" fill="#9b30d9"/>';
  return {
    write:
      sheet +
      '<path d="M32 30h36M32 46h36M32 62h18" ' +
      N +
      '/><g transform="translate(28 26) scale(.75)">' +
      pencil +
      '</g>',
    pencil: '<path d="M8 84c14-26 22 14 34-8s16 10 26 4" ' + N + '/>' + pencil,
    versus: man(28, 34, '#ff7a59') + man(72, 34, '#2f9eff') + '<path d="M54 40l-8 14h9l-7 14" ' + N + '/>',
    vote:
      '<path d="M14 48h72v42H14z" fill="#2f9eff"' +
      S +
      '/><path d="M34 48h32" ' +
      N +
      '/><path d="M36 10h28v38H36z" fill="#fff"' +
      S +
      '/><path d="M43 27l6 7 10-13" ' +
      N +
      '/>',
    double:
      '<path d="M50 4l12 14 18-3 1 18 16 9-10 15 6 17-18 4-5 18-17-6-15 10-9-16-18-2 4-18L3 50l14-12-3-18 19-1z" fill="#ffd23f"' +
      S +
      '/><path d="M28 40l18 24M46 40L28 64M56 46c0-10 18-8 16 2-2 7-12 10-16 16h18" ' +
      N +
      '/>',
    mask:
      '<path d="M8 26c26-10 58-10 84 0 2 34-10 50-26 50-9 0-10-12-16-12s-7 12-16 12C18 76 6 60 8 26z" fill="#9b30d9"' +
      S +
      '/><path d="M22 44c6-6 14-6 18 1-6 6-13 6-18-1zM60 45c4-7 12-7 18-1-5 7-12 7-18 1z" fill="#fff"' +
      S +
      '/>',
    search:
      '<path d="M62 62l28 28" stroke="#1b1b2f" stroke-width="15" stroke-linecap="round"/><path d="M64 64l24 24" stroke="#ff8c2b" stroke-width="7" stroke-linecap="round"/><circle cx="42" cy="42" r="31" fill="#cdeffd"' +
      S +
      '/><path d="M29 43l10 11 18-23" ' +
      N +
      ' style="stroke:#2f9e6b;stroke-width:8"/>',
    blank:
      bubble(8, 12, 84, 62, '#fff') +
      '<path d="M20 32h26M20 54h14M66 54h14" ' +
      N +
      '/><path d="M58 24h22v16H58z" fill="#ffd23f"' +
      S +
      '/>',
    last:
      '<path d="M6 60h28v30H6zM34 34h32v56H34zM66 48h28v42H66z" fill="#cbbdf5"' +
      S +
      '/><path d="M6 60h28v30H6z" fill="#ffd23f"' +
      S +
      '/>' +
      '<circle cx="20" cy="40" r="11" fill="#ff7a59"' +
      S +
      '/>',
    fast: '<path d="M58 4L20 56h24L36 96l42-56H52z" fill="#ffd23f"' + S + '/>',
    talk:
      bubble(6, 10, 62, 44, '#fff') +
      '<path d="M18 26h36M18 38h22" ' +
      N +
      '/>' +
      '<g transform="translate(6 34)">' +
      bubble(34, 6, 56, 38, '#ffd23f') +
      '</g>',
    oops:
      '<circle cx="50" cy="50" r="42" fill="#ffd23f"' +
      S +
      '/><path d="M26 34l16 8-16 8M74 34l-16 8 16 8" ' +
      N +
      '/><path d="M28 62h44c0 28-44 28-44 0z" fill="#fff"' +
      S +
      '/>',
    odd:
      man(22, 20, '#2f9eff') +
      man(78, 20, '#2f9eff') +
      '<g transform="translate(0 32)">' +
      man(50, 22, '#ff3b5c') +
      '</g>',
    puzzled:
      '<circle cx="44" cy="58" r="36" fill="#ffd23f"' +
      S +
      '/><path d="M32 52v1M56 52v1" ' +
      N +
      ' style="stroke-width:9"/><path d="M32 76c8-8 16-8 24-2" ' +
      N +
      '/><path d="M72 22c0-16 22-14 22 0 0 9-10 9-10 18M84 54v1" ' +
      N +
      ' style="stroke-width:8"/>',
    place:
      '<path d="M46 40h9v54h-9z" fill="#a97845"' +
      S +
      '/><path d="M10 12h64l16 16-16 16H10z" fill="#2f9e6b"' +
      S +
      '/><path d="M24 28h36" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
    pin:
      '<ellipse cx="50" cy="88" rx="24" ry="7" fill="#1b1b2f" opacity=".25"/><path d="M50 88C30 60 22 50 22 34a28 28 0 0 1 56 0c0 16-8 26-28 54z" fill="#e6007a"' +
      S +
      '/><circle cx="50" cy="34" r="10" fill="#fff"' +
      S +
      '/>',
    target:
      '<circle cx="50" cy="50" r="42" fill="#fff"' +
      S +
      '/><circle cx="50" cy="50" r="28" fill="#ff3b5c"' +
      S +
      '/><circle cx="50" cy="50" r="13" fill="#fff"' +
      S +
      '/><circle cx="50" cy="50" r="4" fill="#1b1b2f"/>',
    you:
      man(20, 30, '#cbbdf5') +
      man(80, 30, '#cbbdf5') +
      '<g transform="translate(50 46) scale(1.45) translate(-50 -34)">' +
      man(50, 26, '#ffd23f') +
      '</g>',
    secret:
      '<path d="M28 46v-14a22 22 0 0 1 44 0v14" ' +
      N +
      ' style="stroke-width:9"/><rect x="16" y="44" width="68" height="48" rx="9" fill="#ffd23f"' +
      S +
      '/><circle cx="50" cy="64" r="6" fill="#1b1b2f"/><path d="M50 66v12" ' +
      N +
      '/>',
    brain:
      '<path d="M50 20C38 2 14 14 18 32 2 38 4 62 20 66c2 20 24 24 30 10 6 14 28 10 30-10 16-4 18-28 2-34C86 14 62 2 50 20z" fill="#ff9fc4"' +
      S +
      '/><path d="M50 20v56M32 34c6 0 10 4 9 10M68 34c-6 0-10 4-9 10M30 60c6-2 10-1 12 4M70 60c-6-2-10-1-12 4" ' +
      N +
      '/>',
    dark:
      '<rect x="4" y="4" width="92" height="92" rx="14" fill="#141031"/><circle cx="50" cy="52" r="30" fill="#efe6c8"/><circle cx="50" cy="52" r="12" fill="#ff7a59"' +
      S +
      '/><path d="M22 34h28M50 82v14M74 40v30" stroke="#6b3fd4" stroke-width="6" stroke-linecap="round"/>',
    lamp:
      '<path d="M50 14a27 27 0 0 1 15 50v10H35V64a27 27 0 0 1 15-50z" fill="#ffe873"' +
      S +
      '/><path d="M38 84h24M43 94h14M8 40H2M98 40h-6M18 12l-5-5M82 12l5-5" ' +
      N +
      '/>',
    exit:
      '<path d="M22 6h50v88H22z" fill="#19c36b"' +
      S +
      '/><circle cx="60" cy="52" r="4" fill="#1b1b2f"/><path d="M80 50h16M88 42l9 8-9 8" ' +
      N +
      '/>',
    cards: card(36, 50, -14, back) + card(64, 50, 12, '<g transform="scale(.42)">' + heart + '</g>'),
    raise:
      '<path d="M10 66v14c0 14 46 14 46 0V66z" fill="#e8454f"' +
      S +
      '/><path d="M10 48v16c0 14 46 14 46 0V48z" fill="#fff"' +
      S +
      '/><ellipse cx="33" cy="46" rx="23" ry="10" fill="#e8454f"' +
      S +
      '/><path d="M80 82V28M66 42l14-15 14 15" ' +
      N +
      ' style="stroke:#2f9e6b;stroke-width:9"/>',
    best:
      card(18, 58, -22, '') +
      card(34, 50, -11, '') +
      card(50, 47, 0, '') +
      card(66, 50, 11, '') +
      card(82, 58, 22, '<g transform="scale(.42)">' + heart + '</g>'),
    swap:
      card(26, 50, -8, back) +
      card(74, 50, 8, '<g transform="scale(.42)">' + heart + '</g>') +
      '<path d="M34 14c12-9 24-8 34 0M69 3v12H57M66 88c-12 8-24 7-34-1M31 98V86h12" ' +
      N +
      '/>',
    aces:
      card(34, 50, -10, '<path d="M-9 14L0-14 9 14M-6 5H6" ' + N + '/>') +
      card(66, 50, 10, '<path d="M-9-10v22M8-10a7 11 0 1 0 .1 0z" ' + N + '/>'),
    dealer:
      '<path d="M26 40h48v10c0 34-48 34-48 0z" fill="#ffd9b0"' +
      S +
      '/><path d="M20 40h60" ' +
      N +
      '/><path d="M28 14h44v26H28z" fill="#1b7f5c"' +
      S +
      '/><path d="M42 54v1M58 54v1M42 66c6 4 10 4 16 0" ' +
      N +
      '/><path d="M36 88l14-7 14 7v8l-14-6-14 6z" fill="#d4183d"' +
      S +
      '/>',
    loan:
      '<path d="M10 46L50 14l40 32z" fill="#d4183d"' +
      S +
      '/><path d="M18 46h64v44H18z" fill="#fff"' +
      S +
      '/><circle cx="50" cy="67" r="15" fill="#ffd23f"' +
      S +
      '/><path d="M50 60v14" ' +
      N +
      '/>',
    snake:
      '<path d="M14 84h50a15 15 0 0 0 0-30H36a15 15 0 0 1 0-30h32" fill="none" stroke="#1b1b2f" stroke-width="23" stroke-linecap="round"/><path d="M14 84h50a15 15 0 0 0 0-30H36a15 15 0 0 1 0-30h32" fill="none" stroke="#5cb85c" stroke-width="14" stroke-linecap="round"/><circle cx="70" cy="21" r="4" fill="#1b1b2f"/><path d="M80 24h14" stroke="#ff3b5c" stroke-width="5" stroke-linecap="round"/>',
    crash:
      '<path d="M4 62h40" fill="none" stroke="#1b1b2f" stroke-width="23" stroke-linecap="round"/><path d="M4 62h40" fill="none" stroke="#2f9eff" stroke-width="14" stroke-linecap="round"/><path d="M76 96V6" stroke="#1b1b2f" stroke-width="23" stroke-linecap="round"/><path d="M76 96V6" stroke="#ff7a59" stroke-width="14" stroke-linecap="round"/><path d="M56 26l3 18 16-8-8 17 14 10-17 4 2 17-13-12-12 11 1-17-15-3 13-11z" fill="#ffd23f"' +
      S +
      '/>',
    // two snakes side by side, and the lower one has streaks behind it
    beside:
      '<path d="M4 30h92" stroke="#1b1b2f" stroke-width="25"/><path d="M4 30h92" stroke="#ff7a59" stroke-width="15"/><path d="M34 60h40" fill="none" stroke="#1b1b2f" stroke-width="25" stroke-linecap="round"/><path d="M34 60h40" fill="none" stroke="#2f9eff" stroke-width="15" stroke-linecap="round"/><circle cx="76" cy="57" r="4" fill="#1b1b2f"/><path d="M4 53h12M10 65h8M28 86h40M12 86h6" ' +
      N +
      ' style="stroke:#ffd23f;stroke-width:6"/>',
    wrap:
      '<rect x="20" y="16" width="60" height="68" rx="6" fill="#cdeffd"' +
      S +
      '/><path d="M58 50h36M84 39l11 11-11 11M4 50h30" ' +
      N +
      ' style="stroke:#2f9e6b;stroke-width:9"/>',
    wall:
      '<path d="M8 20h84v62H8z" fill="#e0703f"' +
      S +
      '/><path d="M8 41h84M8 61h84M36 20v21M66 20v21M22 41v20M52 41v20M80 41v20M36 61v21M66 61v21" ' +
      N +
      '/>',
    deal: card(24, 60, -24, back) + card(50, 48, 0, back) + card(76, 60, 24, back),
    choose:
      card(24, 62, -8, back) +
      card(76, 62, 8, back) +
      '<g transform="translate(0 -12)">' +
      card(50, 46, 0, '<path d="M-9 1l7 8L10-8" ' + N + '/>') +
      '</g>',
    turnpage:
      '<path d="M18 26h40v58H18z" fill="#fff"' +
      S +
      '/><path d="M28 70c2-26 20-24 18-10s-14 6-8-6" ' +
      N +
      '/><path d="M64 16a32 32 0 0 1 28 34M80 42l12 10 6-14" ' +
      N +
      ' style="stroke:#9b30d9;stroke-width:8"/>',
    heart: '<g transform="translate(50 47) scale(1.55)">' + heart + '</g>',
    field:
      sheet +
      '<path d="M34 40c-6-18 22-24 26-8s-20 22-26 8z" fill="#cbbdf5"' +
      S +
      '/><path d="M36 74l26-14" ' +
      N +
      ' style="stroke:#d8343f;stroke-width:7"/>',
    army:
      '<circle cx="28" cy="34" r="17" fill="#2f9eff"' +
      S +
      '/><circle cx="66" cy="26" r="17" fill="#2f9eff"' +
      S +
      '/><circle cx="44" cy="72" r="17" fill="#2f9eff"' +
      S +
      '/><path d="M66 66h26M82 55l11 11-11 11" ' +
      N +
      '/>',
    // Paper Army: a dash after the piece's own, by hand
    dashes:
      '<circle cx="21" cy="26" r="17" fill="#2f9eff"' +
      S +
      '/><path d="M15 52q-3 9 1 17M23 80q8 7 18 6M54 82q9-4 13-12" ' +
      N +
      ' style="stroke:#2f7fff;stroke-width:8"/><path d="M67 70l3-15L88 24l9 6-18 30z" fill="#ffd23f"' +
      S +
      '/>',
    flick:
      '<path d="M8 92L58 42" ' +
      N +
      ' style="stroke:#d8343f;stroke-width:8"/><path d="M68 4l5 16 15-7-5 16 15 7-16 5 3 17-14-9-11 12-3-16-17 1 12-13-11-12 17 0z" fill="#ff8c2b"' +
      S +
      '/>',
    boxed:
      '<rect x="14" y="14" width="72" height="72" fill="none"' +
      S +
      ' stroke-width="7"/><circle cx="50" cy="50" r="22" fill="#2f9eff"' +
      S +
      '/><path d="M42 42l16 16M58 42L42 58" ' +
      N +
      '/>',
    trophy:
      '<path d="M28 10h44v24c0 32-44 32-44 0z" fill="#ffd23f"' +
      S +
      '/><path d="M28 18H10c0 20 8 26 20 26M72 18h18c0 20-8 26-20 26M50 58v18M32 90h36l-6-14H38z" fill="none"' +
      S +
      '/>',
    // Bumper Brawl: off the ice, a dash, less and less ice
    offIce:
      sea +
      '<path d="M2 58h50q6 0 6 6v8q0 6-6 6H2z" fill="#a9e2f8"/><path d="M2 54h50q7 0 6 10H2z" fill="#fff"/>' +
      ball(29, 33, 21, '#2f9eff', 'cross', 1) +
      '<path d="M62 6l6 8M54 3v8" ' + N + '/>' +
      '<g transform="rotate(24 78 50)">' + ball(78, 50, 17, '#ff7a59', 'scared', -1) + '</g>' +
      '<path d="M54 86q6-14 10 0 6-20 13-2 8-18 11 2 5-12 9 0v3H54z" fill="#fff"/>', // prettier-ignore
    zoom:
      '<path d="M3 34h30M0 50h28M3 66h30" stroke="#2f9cc4" stroke-width="8" stroke-linecap="round"/><circle cx="62" cy="50" r="35" fill="none" stroke="#ffd23f" stroke-width="8"/>' +
      ball(62, 50, 27, '#ff7a59', 'cross', 1),
    melt:
      sea +
      '<circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="7 9"/><circle cx="50" cy="55" r="23" fill="#1d6c94"/><circle cx="50" cy="51" r="23" fill="#fff"/>' +
      ball(50, 49, 14, '#ff7a59', 'scared', 0) +
      '<path d="M8 8l15 15M24 11v13H11M92 8L77 23M76 11v13h13M8 92l15-15M24 89V76H11M92 92L77 77M76 89V76h13" fill="none" stroke="#ffd23f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    // Catch It: under the apple, and no bombs
    catching:
      '<path d="M50 3v10M32 7v7M68 7v7" ' + N + '/><path d="M24 58q0-34 26-34t26 34" ' + N + ' style="stroke:#8a5426;stroke-width:6"/>' +
      '<circle cx="50" cy="40" r="15" fill="#e8313f"' + S + '/><path d="M50 25q2-8 10-7" ' + N + ' style="stroke:#4c9a2a"/>' +
      '<path d="M22 56h56l-7 34H29z" fill="#c98a45"' + S + '/><path d="M39 66l2 17M61 66l-2 17" stroke="#8a5426" stroke-width="4"/><path d="M16 50h68v12H16z" fill="#2f9eff"' + S + '/>' +
      '<path d="M16 72H4M10 65l-7 7 7 7M84 72h12M90 65l7 7-7 7" ' + N + ' style="stroke:#e6007a;stroke-width:6"/>', // prettier-ignore
    noBombs:
      '<circle cx="48" cy="56" r="27" fill="#3d3850"' + S + '/><path d="M36 46q4-9 12-9" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M62 30q6-14 16-10" ' + N + '/><path d="M80 6l3 9 9-2-5 8 6 7-9 0-4 8-4-8-9 0 6-7-4-8 9 2z" fill="#ff8c2b"/>' +
      '<circle cx="50" cy="50" r="43" fill="none" stroke="#e8313f" stroke-width="9"/><path d="M20 20l60 60" stroke="#e8313f" stroke-width="9"/>', // prettier-ignore
    // Tag: run from the one with the ring, and hand it on
    runAway:
      '<circle cx="33" cy="35" r="25" fill="none" stroke="#1b1b2f" stroke-width="12"/><circle cx="33" cy="35" r="25" fill="none" stroke="#ffc414" stroke-width="8"/>' +
      ball(33, 35, 18, '#9b30d9', 'cross', 1) +
      ball(79, 56, 17, '#2fb35a', 'scared', -1) +
      '<path d="M50 66h8M46 76h10" ' + N + '/><path d="M54 86h32M79 79l8 7-8 7" ' + N + ' style="stroke:#2f7fff;stroke-width:8"/>', // prettier-ignore
    gotYou:
      '<circle cx="34" cy="62" r="26" fill="none" stroke="#1b1b2f" stroke-width="12"/><circle cx="34" cy="62" r="26" fill="none" stroke="#ffc414" stroke-width="8"/>' +
      ball(34, 62, 19, '#9b30d9', 'glad', 1) +
      ball(80, 64, 17, '#2fb35a', 'scared', -1) +
      '<path d="M31 22q22-18 42 6M75 12l-1 17-16-3" ' + N + ' style="stroke:#1b1b2f;stroke-width:12"/><path d="M31 22q22-18 42 6M75 12l-1 17-16-3" ' + N + ' style="stroke:#ffc414;stroke-width:7"/>', // prettier-ignore
    // Blast Radius: pull back and it flies the other way, all at once, the wind, the water
    tankAim:
      '<path d="M50 44Q66 4 92 14" ' + N + ' stroke-dasharray="2 11" style="stroke:#d8343f;stroke-width:7"/>' +
      tank(38, 58, 1.05, '#2f9eff', -50) +
      '<path d="M30 66L12 86" stroke="#ff8c2b" stroke-width="7" stroke-linecap="round"/><path d="M6 76L6 94 24 94" ' + N + ' style="stroke:#ff8c2b;stroke-width:7"/>', // prettier-ignore
    crossfire:
      '<path d="M26 58Q44 8 76 26M74 58Q58 4 24 26" ' + N + ' stroke-dasharray="1 10"/>' +
      '<circle cx="76" cy="28" r="9" fill="#1b1b2f"/><circle cx="24" cy="28" r="9" fill="#1b1b2f"/><path d="M50 2l4 10 10-3-4 9 9 5-10 3 2 10-9-6-7 7-1-10-10-1 7-7-5-8 10 1z" fill="#ff8c2b"' + S + '/>' +
      tank(24, 72, 0.85, '#2f9eff', -60) + tank(76, 72, 0.85, '#ff5a7a', -120), // prettier-ignore
    windy:
      '<g fill="#fff"' + S + '><path d="M10 40a13 13 0 0 1 14-18 16 16 0 0 1 28 4 11 11 0 0 1-2 22H18a9 9 0 0 1-8-8z"/></g><path d="M22 33v1M34 33v1" ' + N + ' style="stroke-width:6"/><ellipse cx="42" cy="40" rx="4" ry="4.5" fill="#1b1b2f"/>' +
      '<path d="M58 34h28M58 46h36M54 58h24" stroke="#2f7fff" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M8 92Q26 56 60 76" ' + N + ' stroke-dasharray="1 10"/><circle cx="74" cy="82" r="10" fill="#1b1b2f"/><path d="M88 74l8 8-8 8" ' + N + '/>', // prettier-ignore
    flood:
      '<path d="M14 98Q26 54 50 54T86 98z" fill="#8a5a2b"' + S + '/><path d="M26 66Q36 53 50 53T74 66" fill="none" stroke="#4caf50" stroke-width="8" stroke-linecap="round"/>' +
      tank(50, 40, 0.85, '#ff7a59', -90) +
      '<path d="M2 78q8-9 16 0t16 0 16 0 16 0 16 0 16 0v20H2z" fill="#2f9eff" opacity=".92"/><path d="M13 70V44M5 53l8-10 8 10M87 70V44M79 53l8-10 8 10" ' + N + ' style="stroke:#2f7fff;stroke-width:7"/>', // prettier-ignore
    // Coffee Royale: from the edges, a dry part that moves, spills
    coffeeEdges:
      '<path d="M6 6h88v88H6z" fill="#7a4a20"' +
      S +
      '/><path d="M30 28q20-6 40 2 6 20-1 40-20 6-40-1-6-20 1-41z" fill="#fff"/><path d="M12 50h12M88 50H76M50 12v10M50 88V78" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
      soaked(22, 78),
    coffeeMoves:
      '<path d="M6 6h88v88H6z" fill="#7a4a20"' +
      S +
      '/><path d="M14 18q18-6 34 1 5 18 0 34-17 5-34-1-5-17 0-34z" fill="#fff" opacity=".45"/><path d="M50 46q18-6 34 1 5 18 0 34-17 5-34-1-5-17 0-34z" fill="#fff"/><path d="M34 38l22 20M57 46v13H44" ' +
      N +
      '/>' +
      soaked(26, 76),
    coffeeSpills:
      '<path d="M8 8h84v84H8z" fill="#fff"' +
      S +
      '/><path d="M34 16c18-4 26 10 20 24s-26 12-30 0 0-22 10-24zM66 42c22-4 26 14 20 30s-30 14-38 0 2-28 18-30z" fill="#7a4a20"/><circle cx="26" cy="72" r="8" fill="#7a4a20"/><circle cx="76" cy="26" r="5" fill="#7a4a20"/>' +
      soaked(67, 63),
    // One that goes on growing, ring around ring, and the next drop
    coffeeDrip:
      '<path d="M8 8h84v84H8z" fill="#fff"' +
      S +
      '/><path d="M40 24c26-6 42 12 38 34s-28 32-48 24S8 54 16 40s12-14 24-16z" fill="#7a4a20" opacity=".3"/><path d="M42 34c17-4 28 8 25 23s-19 21-32 16-16-18-11-27 10-10 18-12z" fill="#7a4a20" opacity=".5"/><path d="M43 44c9-2 15 4 13 12s-10 11-17 8-8-9-6-14 5-5 10-6z" fill="#7a4a20"/><path d="M78 12q9 12 9 17a9 9 0 0 1-18 0q0-5 9-17z" fill="#7a4a20"/>' +
      soaked(66, 74),
  };
})();
// It as an element. For PICTURES too, and a number if there's neither: rules without a picture.
function sign(name, n) {
  var box = el('span', 'sign'),
    cv;
  if (name && owns(SIGNS, name))
    box.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%">' + SIGNS[name] + '</svg>';
  else if (name && (owns(PICTURES, name) || owns(AVATARS, name))) {
    cv = el('canvas');
    cv.width = cv.height = 200;
    paintLater(cv, { picture: name, who: { color: '#2f9eff', icon: 'cat' } }); // who drives it, if it needs somebody
    put(box, cv);
  } else put(box, el('b', '', n));
  return box;
}
