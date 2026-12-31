// Jeepney Crew's drawings: what goes in a 100 x 100 svg, looking to the right
const LINE = 'stroke="#2b1b3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"',
  eye = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#2b1b3d"/>`,
  tire = `<circle cx="50" cy="50" r="42" fill="#2b2b35"/><circle cx="50" cy="50" r="24" fill="#c9d3da"/><circle cx="50" cy="50" r="8" fill="#e6194b"/>
    <path d="M50 28v10M50 62v10M28 50h10M62 50h10" stroke="#6b7680" stroke-width="5"/>`;
// The one who drives has a cap and a steering wheel, so nobody takes it for an order. The hen of public/pictures.js, otherwise.
const HEN = `<path d="M44 76v18h8M58 76v18h8" fill="none" stroke="#f0932b" stroke-width="5"/><path d="M24 58L2 32l30 10z" fill="#e6e0d4"/><ellipse cx="48" cy="58" rx="30" ry="23" fill="#fff"/><circle cx="58" cy="18" r="6" fill="#e8454f"/>
    <ellipse cx="70" cy="34" rx="15" ry="16" fill="#fff"/><ellipse cx="80" cy="46" rx="4" ry="6" fill="#e8454f"/><path d="M83 29l15 6-15 5z" fill="#f0932b"/><circle cx="75" cy="32" r="3.500" fill="#26232e"/>`,
  zzz =
    '<path d="M70 26h12L70 40h12M86 8h10L86 20h10" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>';
const balloon = color =>
    `<path d="M50 76c-6 8 6 12 0 22" fill="none" stroke="#8a8794" stroke-width="3"/><path d="M50 72l-7 9h14z" fill="${color}" ${LINE}/><ellipse cx="50" cy="40" rx="29" ry="34" fill="${color}" ${LINE}/><ellipse cx="40" cy="27" rx="6" ry="10" fill="#fff" opacity=".7"/>`,
  slipper = color =>
    `<path d="M22 30C22 12 50 4 62 20c10 14 4 26 10 40 8 18 4 34-12 34-18 0-20-16-26-30-6-12-12-20-12-34z" fill="${color}" ${LINE}/><path d="M44 18L30 48M44 18l24 24" fill="none" stroke="#2b1b3d" stroke-width="8" stroke-linecap="round"/>`,
  oneEgg = (x, y) =>
    `<ellipse cx="${x}" cy="${y}" rx="20" ry="26" fill="#fff3d6" ${LINE}/><ellipse cx="${x - 7}" cy="${y - 9}" rx="4" ry="7" fill="#fff"/>`,
  duck = (color, face) =>
    `<path d="M10 50c10 6 16 4 24 0h34c12 24-4 38-26 38S8 74 10 50z" fill="${color}" ${LINE}/><circle cx="64" cy="34" r="24" fill="${color}" ${LINE}/>${face}`,
  person = (hair, face, more = '') =>
    `<path d="M14 98c2-26 18-30 36-30s34 4 36 30z" fill="#5a8fd0" ${LINE}/><circle cx="50" cy="42" r="27" fill="#e9b98a" ${LINE}/>${hair}${face}${more}`,
  glasses =
    '<path d="M30 42h12M58 42h12M46 42h8" stroke="#2b1b3d" stroke-width="3"/><circle cx="39" cy="42" r="8" fill="#fff" fill-opacity=".5" stroke="#2b1b3d" stroke-width="3"/><circle cx="61" cy="42" r="8" fill="#fff" fill-opacity=".5" stroke="#2b1b3d" stroke-width="3"/>';
const ROOSTER = `<path d="M44 78v16h8M58 78v16h8" fill="none" stroke="#f0932b" stroke-width="5"/><path d="M30 66C4 62 4 30 16 16c2 14 8 18 14 22M30 60C14 48 20 24 32 18c-2 14 4 20 8 28" fill="#2a6f5b" ${LINE}/><path d="M24 58c6 0 26-4 32-26l24-4c4 26-6 52-30 52-16 0-24-10-26-22z" fill="#c8481f" ${LINE}/><path d="M56 22c-4-14 6-14 8-8 2-10 12-8 10 0 8-4 12 4 6 12z" fill="#e6194b" ${LINE}/><path d="M80 28l16 6-14 6z" fill="#ffc52e" ${LINE}/><ellipse cx="80" cy="50" rx="5" ry="8" fill="#e6194b"/>${eye(71, 32)}`;
const ART = {
  redBalloon: balloon('#e6194b'),
  blueBalloon: balloon('#2f7fff'),
  slipper: slipper('#ffb52e'),
  greenSlipper: slipper('#3fae52'),
  pinkSlipper: slipper('#ff7fae'),
  oneEgg: oneEgg(50, 52),
  twoEggs: oneEgg(28, 54) + oneEgg(72, 54),
  happyDuck: duck(
    '#ffd93b',
    `${eye(62, 28)}${eye(76, 28)}<path d="M66 38c10-4 22-2 26 2-6 10-20 12-26 6z" fill="#ff8c2b" ${LINE}/><path d="M54 18c4-6 8-6 12-2" fill="none" ${LINE}/>`
  ),
  angryDuck: duck(
    '#ffd93b',
    `${eye(62, 31)}${eye(78, 31)}<path d="M66 46c8-8 20-8 26-2l-2 6-22 2z" fill="#ff8c2b" ${LINE}/><path d="M52 17l16 8M88 17l-14 8" ${LINE} stroke-width="6"/><path d="M34 12l-6-8M28 22l-10-4" stroke="#e6194b" stroke-width="5" stroke-linecap="round"/>`
  ),
  lola: person(
    `<path d="M22 42C18 14 38 8 50 8s32 6 28 34c-6-12-14-16-28-16s-22 4-28 16z" fill="#e4e4ee" ${LINE}/><circle cx="50" cy="9" r="9" fill="#e4e4ee" ${LINE}/>`,
    glasses,
    `<path d="M40 56c6 6 14 6 20 0" fill="none" ${LINE}/>`
  ),
  lolo: person(
    `<path d="M22 40c2-8 6-12 10-12M78 40c-2-8-6-12-10-12" fill="none" stroke="#e4e4ee" stroke-width="9" stroke-linecap="round"/>`,
    `<path d="M32 42c4 4 10 4 14 0M54 42c4 4 10 4 14 0" fill="none" ${LINE}/><path d="M34 54c6-6 26-6 32 0-6 5-26 5-32 0z" fill="#e4e4ee" ${LINE}/>`,
    `<path d="M76 14h12L76 28h12" fill="none" stroke="#5a4fcf" stroke-width="4" stroke-linejoin="round"/>`
  ),
  baby: `<circle cx="50" cy="52" r="36" fill="#ffd9b0" ${LINE}/><path d="M44 16c0-12 14-12 12-2-2 6-8 4-8 0" fill="none" ${LINE}/><path d="M28 46l10-4M72 46l-10-4" ${LINE}/><path d="M34 62c0-12 32-12 32 0 0 16-32 16-32 0z" fill="#8b1e2d" ${LINE}/><path d="M28 54c-4 6-6 10-2 12 4 0 4-6 2-12zM74 54c4 6 6 10 2 12-4 0-4-6-2-12z" fill="#2f9bff"/>`,
  durian: `<path d="M50 6l8 10 12-6 2 13 13-1-2 13 12 5-7 11 8 10-12 6 1 13-13 1-4 12-12-5-6 10-6-10-12 5-4-12-13-1 1-13-12-6 8-10-7-11 12-5-2-13 13 1 2-13 12 6z" fill="#a3b84a" ${LINE}/><path d="M34 34l5 7 5-7M56 34l5 7 5-7M30 54l5 7 5-7M46 52l5 7 5-7M62 54l5 7 5-7M40 70l5 7 5-7" fill="none" stroke="#5f7022" stroke-width="4" stroke-linejoin="round"/>`,
  whistle: `<path d="M8 34h50v14c14 0 26 10 26 24S72 94 58 94 32 84 32 72V56H8z" fill="#ffd23f" ${LINE}/><circle cx="58" cy="72" r="9" fill="#2b1b3d"/><path d="M66 26l6-14M80 34l12-10M86 48h12" ${LINE}/>`,
  rooster: ROOSTER,
  // On somebody's lap, and it isn't sorry
  passenger:
    person(
      `<path d="M14 34C20 6 80 6 86 34z" fill="#e8c46a" ${LINE}/><path d="M4 36c30-8 62-8 92 0" fill="none" stroke="#b98343" stroke-width="7" stroke-linecap="round"/>`,
      `${eye(40, 44)}${eye(60, 44)}<path d="M40 56c6 5 14 5 20 0" fill="none" ${LINE}/>`
    ) + `<g transform="translate(34 44) scale(.62)">${ROOSTER}</g>`,
  plant: `<path d="M50 62V34" stroke="#2f9e4f" stroke-width="6"/><path d="M50 44C28 46 16 32 16 16c20 0 34 10 34 28zM50 38C52 20 66 8 86 10c0 18-14 30-36 28z" fill="#5cc46f" ${LINE}/><path d="M24 60h52l-8 34H32z" fill="#c8601f" ${LINE}/><path d="M20 58h60v10H20z" fill="#e07a34" ${LINE}/>`,
  mosquito: `<path d="M44 40C28 14 8 14 6 26s20 18 38 18zM56 40c16-26 36-26 38-14s-20 18-38 18z" fill="#d9f3ff" ${LINE}/><path d="M40 56L20 76v14M60 56l20 20v14M44 62L36 92M56 62l8 30" fill="none" ${LINE}/><ellipse cx="50" cy="54" rx="11" ry="18" fill="#6d7480" ${LINE}/><circle cx="50" cy="32" r="11" fill="#6d7480" ${LINE}/><path d="M50 40v26" stroke="#e6194b" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="30" r="3" fill="#fff"/><circle cx="54" cy="30" r="3" fill="#fff"/>`,
  driver: `${HEN}<path d="M53 25c-1-20 33-21 33-2z" fill="#2450b8" ${LINE}/><path d="M80 20h16c2 4 0 6-4 6H80z" fill="#15275e"/><circle cx="70" cy="15" r="4" fill="#ffd23f"/><path d="M62 60l22 8" stroke="#e6e0d4" stroke-width="7" stroke-linecap="round"/><ellipse cx="90" cy="68" rx="7" ry="17" fill="none" stroke="#2b1b3d" stroke-width="5"/>`,
  chicks: `<circle cx="32" cy="42" r="19" fill="#ffe680" ${LINE}/><circle cx="68" cy="42" r="19" fill="#ffe680" ${LINE}/><path d="M24 28l8-18 8 18zM60 28l8-18 8 18z" fill="#ff8c2b" ${LINE}/>${eye(24, 40)}${eye(40, 40)}${eye(60, 40)}${eye(76, 40)}
    <path d="M6 56h88c0 22-16 34-44 34S6 78 6 56z" fill="#a9713a" ${LINE}/><path d="M16 66l20 8M34 62l24 14M56 64l24 6M24 80l22-6M58 82l20-8" stroke="#7a4a24" stroke-width="4" stroke-linecap="round"/>`,
  ear: `<path d="M34 92c-10-8-8-20-12-32C14 30 30 8 54 8s36 20 30 40c-4 14-16 16-18 28-2 14-20 26-32 16z" fill="#ffd9b0" ${LINE}/><path d="M36 48c-4-18 6-26 18-26s18 10 14 20c-4 8-14 8-14 18 0 6-6 8-10 4" fill="none" ${LINE}/>`,
  lechon: `<path d="M2 52h96" stroke="#8a5a2e" stroke-width="6" stroke-linecap="round"/><path d="M28 66l-8 14M40 70l-4 14M62 70l6 14M70 66l10 12" stroke="#8f3d14" stroke-width="7" stroke-linecap="round"/><ellipse cx="46" cy="52" rx="32" ry="21" fill="#c8601f" ${LINE}/>
    <path d="M66 36l2-16 14 12z" fill="#a84a14" ${LINE}/><circle cx="76" cy="48" r="16" fill="#c8601f" ${LINE}/><ellipse cx="88" cy="50" rx="6" ry="8" fill="#a84a14" ${LINE}/><circle cx="92" cy="60" r="6" fill="#e6194b" ${LINE}/><path d="M70 43l7 3" ${LINE}/><path d="M24 44c8-8 22-8 30-4M26 56c10 6 22 6 30 2" fill="none" stroke="#ffb066" stroke-width="4" stroke-linecap="round"/>`,
  asleep: `<path d="M8 80c-4-28 22-38 44-36 24 2 34 18 36 36z" fill="#6d7480" ${LINE}/><path d="M60 58C42 50 42 36 54 32c-2 10 8 14 16 16z" fill="#f1e6cf" ${LINE}/><path d="M58 60c10-12 32-8 36 6 2 10-2 16-12 16H62c-10-4-10-14-4-22z" fill="#7d8591" ${LINE}/><ellipse cx="90" cy="72" rx="7" ry="8" fill="#b9a7a0" ${LINE}/><path d="M70 66c3 3 6 3 9 0" fill="none" ${LINE}/>${zzz}`,
  feet: `<path d="M36 0L24 46l-14 30M64 0l8 44 20 24" fill="none" stroke="#2b1b3d" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 0L24 46l-14 30M64 0l8 44 20 24" fill="none" stroke="#ffd9b0" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 82l20 6M84 76l14-12" stroke="#e6194b" stroke-width="13" stroke-linecap="round"/>`,
  horn: `<path d="M34 42L84 16v68L34 58z" fill="#ffc52e" ${LINE}/><circle cx="24" cy="50" r="16" fill="#e6194b" ${LINE}/><path d="M91 34l7-5M93 50h7M91 66l7 5" ${LINE}/>`,
  pig: `<path d="M30 74v14M42 76v12M62 76v12M74 72v16" ${LINE}/><ellipse cx="50" cy="56" rx="34" ry="24" fill="#ff9ec0" ${LINE}/>
    <path d="M16 52c-10-2-8-14 0-10" fill="none" ${LINE}/><path d="M60 34l4-16 14 12z" fill="#ff7fae" ${LINE}/><circle cx="76" cy="46" r="18" fill="#ff9ec0" ${LINE}/>
    <ellipse cx="88" cy="50" rx="8" ry="10" fill="#ff7fae" ${LINE}/>${eye(74, 40)}`,
  carabao: `<path d="M26 70v20M40 74v16M60 74v16M70 70v20" ${LINE}/><ellipse cx="46" cy="56" rx="34" ry="23" fill="#6d7480" ${LINE}/><path d="M12 50c-6 8-4 16-2 22" fill="none" ${LINE}/>
    <path d="M64 34C40 24 40 8 56 6c-4 12 6 18 18 20z" fill="#f1e6cf" ${LINE}/><path d="M66 28c14-8 26 2 28 16 2 10 0 18-8 18-12 0-22-10-24-20z" fill="#7d8591" ${LINE}/>
    <ellipse cx="88" cy="54" rx="7" ry="8" fill="#b9a7a0" ${LINE}/>${eye(80, 38)}`,
  goat: `<path d="M28 70v20M40 72v18M58 72v18M68 68v22" ${LINE}/><ellipse cx="46" cy="56" rx="30" ry="19" fill="#fff6e0" ${LINE}/><path d="M66 24c-2-12-12-18-20-14M74 22c0-10-6-16-12-18" fill="none" ${LINE}/>
    <path d="M60 50l4-24 14-4 16 16-4 10-14 2-6 10z" fill="#fff6e0" ${LINE}/><path d="M82 50l2 14 6-14z" fill="#c9b48a" ${LINE}/>${eye(77, 34)}`,
  mic: `<path d="M46 50L18 82l8 8 32-28z" fill="#5a4fcf" ${LINE}/><circle cx="64" cy="36" r="24" fill="#c9d3da" ${LINE}/><path d="M46 28l34 22M54 18l32 22M50 48l22-32M62 58l24-32" stroke="#7d8591" stroke-width="3"/>`,
  umbrella: `<path d="M50 48v34c0 12-16 12-16 0" fill="none" ${LINE}/><path d="M8 52C10 22 30 12 50 12s40 10 42 40c-8-8-20-8-28 0-8-8-20-8-28 0-8-8-20-8-28 0z" fill="#2f9bff" ${LINE}/><path d="M36 52c0-20 8-34 14-40 6 6 14 20 14 40-8-8-20-8-28 0z" fill="#ffd23f" ${LINE}/>`,
  fan: `<path d="M50 60v28M30 90h40" ${LINE}/><circle cx="50" cy="42" r="34" fill="#d9f3ff" ${LINE}/><path d="M50 42c-20-6-20-24-4-26 8 6 8 16 4 26zM50 42c16-14 30-2 24 12-8 4-18-2-24-12zM50 42c4 20-12 28-22 16 0-10 10-16 22-16z" fill="#14a4a4" ${LINE}/><circle cx="50" cy="42" r="5" fill="#fff" ${LINE}/>`,
  tire,
  mango: `<path d="M18 62c-4-26 20-44 44-40 22 4 28 26 16 42-14 20-54 24-60-2z" fill="#ffb52e" ${LINE}/><path d="M66 22c2-10 12-16 24-14-2 12-12 18-24 14z" fill="#3fae52" ${LINE}/><path d="M32 46c4-8 12-12 20-12" fill="none" stroke="#fff3c4" stroke-width="6" stroke-linecap="round"/>`,
  // The jeepney
  cab: `<path d="M0 34h100v24H0z" fill="#3b2a4a" opacity=".6"/><path d="M0 34h2v24H0zM49 34h3v24h-3zM98 34h2v24h-2z" fill="#c9d3da"/><path d="M0 26h100v6H0z" fill="#ffd23f"/><path d="M0 32h100v2.500H0z" fill="#e6194b"/>
    <path d="M0 57h100v28H0z" fill="#d81b46"/><path d="M0 57h100v2H0z" fill="#c9d3da"/><path d="M0 74h100v4H0z" fill="#ffd23f"/><path d="M0 79h100v2.500H0z" fill="#2f7fff"/><path d="M0 85h100v3H0z" fill="#c9d3da"/>
    <path d="M12.500 61l5 5-5 5-5-5zM87.500 61l5 5-5 5-5-5z" fill="#3fd0c0"/><circle cx="25" cy="66" r="4" fill="#ffd23f"/><circle cx="75" cy="66" r="4" fill="#ffd23f"/>`,
  hood: `<path d="M2 36L16 0h6L12 36z" fill="#c9d3da"/><path d="M0 35h74c14 0 18 8 18 18v31H0z" fill="#d81b46"/><path d="M0 35h74c6 0 10 2 13 5H0z" fill="#ff5d7c"/><path d="M0 62h92v7H0z" fill="#ffd23f"/><path d="M0 71h92v4H0z" fill="#2f7fff"/>
    <path d="M84 45h9v24h-9z" fill="#c9d3da"/><path d="M86 48h7M86 53h7M86 58h7M86 63h7" stroke="#6b7680" stroke-width="2"/><path d="M22 84a26 26 0 0 1 52 0z" fill="#2b1b3d"/><path d="M12 46l6 6-6 6-6-6zM34 44l6 6-6 6-6-6zM56 44l6 6-6 6-6-6z" fill="#3fd0c0"/>`,
  flag: `<path d="M20 98V6" ${LINE}/><path d="M22 8l66 18-66 20z" fill="#2f7fff"/><path d="M22 27l66-1-66 20z" fill="#e6194b"/><path d="M22 8l24 19-24 19z" fill="#fff"/><circle cx="31" cy="27" r="5" fill="#ffd23f"/>`,
  mirror: `<path d="M10 90L50 50" ${LINE}/><ellipse cx="60" cy="38" rx="26" ry="32" fill="#c9d3da" ${LINE}/><ellipse cx="60" cy="38" rx="17" ry="23" fill="#d9f3ff"/>`,
  lamp: `<circle cx="50" cy="50" r="42" fill="#c9d3da" ${LINE}/><circle cx="50" cy="50" r="29" fill="#fff3a0"/><circle cx="42" cy="42" r="9" fill="#fff"/>`,
  horse: `<path d="M22 96l6-26M38 96l-2-26M62 70l14 12M58 72l20-6" ${LINE}/><path d="M18 62c-8 2-12 10-10 20" fill="none" ${LINE}/><path d="M20 62c4-14 24-12 36-16l8-26 12-10 2 10 16 12-4 8-14-2c0 18-6 34-20 36-14 0-34 4-36-12z" fill="#e8eef2" ${LINE}/><path d="M62 18c-8 6-12 16-12 26" stroke="#ffd23f" stroke-width="7" fill="none"/>${eye(78, 22)}`,
  sign: `<rect x="2" y="30" width="96" height="38" rx="6" fill="#fffbe6" stroke="#2f7fff" stroke-width="5"/><text x="50" y="58" font-family="sans-serif" font-weight="bold" font-size="24" text-anchor="middle" textLength="80" fill="#d81b46">FIESTA</text>`,
  bumper: `<rect x="4" y="34" width="92" height="30" rx="12" fill="#c9d3da" ${LINE}/><path d="M14 44h72" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  mud: `<ellipse cx="50" cy="52" rx="48" ry="15" fill="#6b4423"/><ellipse cx="44" cy="49" rx="34" ry="8" fill="#855a33"/><circle cx="16" cy="38" r="5" fill="#6b4423"/><circle cx="86" cy="36" r="6" fill="#6b4423"/>`,
  // What it drives past
  rain: `<path d="M12 4L6 26M40 0l-6 22M70 8l-6 22M94 2l-6 22M24 38l-6 22M54 34l-6 22M84 40l-6 22M12 72L6 94M40 70l-6 22M68 74l-6 22M96 70l-6 22" stroke="#cfe6f5" stroke-width="2.500" stroke-linecap="round" opacity=".7"/>`,
  pine: `<path d="M44 78h12v20H44z" fill="#6b4a2c"/><path d="M50 2l22 32H60l18 24H64l22 24H14l22-24H22l18-24H28z" fill="#2c5f4a"/>`,
  house: `<path d="M14 44h72v54H14z" fill="#8d5a86"/><path d="M6 46L50 14l44 32z" fill="#5b3560"/><path d="M24 56h16v16H24zM60 56h16v16H60zM43 74h14v24H43z" fill="#ffd978"/><path d="M32 56v16M68 56v16" stroke="#8d5a86" stroke-width="2"/>`,
  church: `<path d="M10 58h80v40H10z" fill="#c9b08f"/><path d="M34 28h32v70H34z" fill="#dcc6a4"/><path d="M30 30L50 8l20 22z" fill="#8b5a4a"/><path d="M50 0v12M45 4h10" stroke="#fff3c4" stroke-width="3"/><circle cx="50" cy="44" r="7" fill="#ffd978"/><path d="M42 98V76c0-10 16-10 16 0v22z" fill="#7a4a24"/><path d="M18 70h8v14h-8zM74 70h8v14h-8z" fill="#ffd978"/>`,
  bunting: `<path d="M0 40c20 14 80 14 100 0" fill="none" stroke="#fff" stroke-width="1.500"/><path d="M4 42l12 5-8 12z" fill="#e6194b"/><path d="M22 48l13 2-7 13z" fill="#ffd23f"/><path d="M42 51h14l-7 13z" fill="#2f9bff"/><path d="M63 50l13-2-5 13z" fill="#5fe08a"/><path d="M82 47l12-5-3 13z" fill="#ff7fae"/>`,
  road: `<path d="M0 29h100v45H0z" fill="#55525f"/><path d="M0 29h100v2H0zM0 72h100v2H0z" fill="#8a8794"/><path d="M8 51h34v3H8zM58 51h34v3H58z" fill="#ffe9a0"/>`,
  palm: `<path d="M46 98c2-24 0-40 6-62l7 2c-6 20-4 36-4 60z" fill="#9a6b3f"/><path d="M55 36C40 18 22 20 10 34c16-4 30-2 45 2zM55 36C52 16 36 6 22 8c14 6 24 16 33 28zM55 36c2-20 18-30 32-26-14 6-24 14-32 26zM55 36c14-14 32-10 40 6-14-6-26-6-40-6zM55 36c-14 4-24 14-26 28 8-12 16-20 26-28zM55 36c12 6 20 16 20 30-6-12-12-20-20-30z" fill="#2f9e4f"/><circle cx="52" cy="40" r="5" fill="#7a4a24"/><circle cx="60" cy="41" r="5" fill="#7a4a24"/>`,
  hut: `<path d="M22 70v28M78 70v28M50 70v28" stroke="#7a5230" stroke-width="5"/><path d="M18 44h64v30H18z" fill="#d9a860"/><path d="M18 52h64M18 60h64M18 68h64" stroke="#b98343" stroke-width="2"/><path d="M42 50h16v24H42z" fill="#5a3a20"/><path d="M4 48L34 10h32l30 38z" fill="#b8893f"/><path d="M20 46l20-34M50 46V12M80 46L60 12" stroke="#8f6628" stroke-width="3"/>`,
  icon: '<path d="M4 14h28v18H4zM32 20h8l4 5v7H32M4 21h28M13 14v7M22 14v7"/><circle cx="13" cy="34" r="4.500"/><circle cx="35" cy="34" r="4.500"/>',
};
module.exports = { ART, LINE };
