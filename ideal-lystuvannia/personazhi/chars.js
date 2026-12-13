// Склад фільму «Ідеальне листування». Кольори — вхід рушія під ACES (не еталон):
// шкіра #f8d09a замість #f3e4c5, темні (L* < 35) світліші на крок.
const SKIN = 0xf8d09a, SKIN_HEX = '#f8d09a';

export const CAST = {
  // ГОЛОВНИЙ. Холодна домінанта.
  vin: {
    name: 'Він', role: 'головний',
    code: 'Т1-Б2-В0-Д3-П3-Г2-Р1-НЖ7-З0-Н1-Ф2-А5/6/7-К1/1-Ч3(каштановий)-У0-О6-Ір1 · Пс1 Бр2 Рт2',
    t: 1, fit: 3, skin: SKIN, skinFaceHex: SKIN_HEX,
    top: 0x2f5fa8, fabric: 'rib', collar: 'turtle', cuff: 'rib', cuffColor: 0x2a5596, accent: 0xf1e6cf,
    bottom: 'pants', bottomColor: 0x5c626e,
    hair: { style: 'curls', light: 0x6e3820, dark: 0x45210f },
    face: { ir: 1, ps: 1, br: 2, rt: 2, stubble: true, browColor: '#3a2418' },
    poses: { L: 'phone', R: 'down' },
    details: [
      { type: 'pin', x: -0.2, y: 1.72, color: 0xd8403a },
      { type: 'watch', side: 'R' },
      { type: 'phone' },
    ],
  },
  // ГОЛОВНА. Тепла домінанта.
  vona: {
    name: 'Вона', role: 'головна',
    code: 'Т1-Б5-В0-Д1-П1-Г1-Р2-НЖ5-З2-Н1-Ф7-А6-К7/2-Ч6(чорний)-У0-О5-Ір3 · Пс1 Бр3 Рт3, вії',
    t: 1, fit: 1, skin: SKIN, skinFaceHex: SKIN_HEX,
    top: 0xd8403a, collar: 'peter', cuff: 'turn', cuffColor: 0xfaf6ee, accent: 0xfaf6ee,
    bottom: 'skirt', bottomColor: '#f1e6cf', dotColor: '#d8403a', skirtLen: 0.6, flare: 1.32, beltColor: 0x6e3820,
    hair: { style: 'bob', light: 0x40312a, dark: 0x231915 },
    face: { ir: 3, ps: 1, br: 3, rt: 3, lashes: true, freckles: true },
    poses: { L: 'down', R: 'hip' },
    details: [
      { type: 'buttons', n: 3, y: 1.72, step: 0.14, latun: true },
      { type: 'brooch', x: 0.16, y: 1.9 },
      { type: 'buckle' },
    ],
  },
  // ДРУГОРЯДНА. Не бере домінант і уборів головних; ≤ 3 спільних значення.
  podruha: {
    name: 'Подруга', role: 'другорядна',
    code: 'Т2-Б3-В4-Д2-П2-Г4-Р6-НЖ7-З2-Н1-Ф4-А2-К4/1-Ч9(рудий)-У4-О2-Ір4 · Пс3 Бр6 Рт4',
    t: 2, fit: 2, skin: SKIN, skinFaceHex: SKIN_HEX,
    top: 0x7a8a3a, collar: 'lapel', top2: 0x6a7832, inner: 0xf1e6cf, cuff: 'wide', sleeveR: 0.068, accent: 0xf1e6cf,
    bottom: 'jeans', bottomColor: '#44559a',
    hair: { style: 'waves', light: 0xd0642a, dark: 0x9a3e1a },
    hat: { type: 'beret', light: 0x9c2f4a, dark: 0x6e2236 },
    face: { ir: 4, ps: 3, br: 6, rt: 4, glasses: 'square', lashes: true },
    poses: { L: 'hip', R: 'down' },
    details: [
      { type: 'zip' },
      { type: 'buttons', n: 2, x: 0.2, y: 1.95, step: 0.3, latun: true },
      { type: 'bag', side: 'R', color: 0x6e3820 },
    ],
  },
  // МАСОВКА (бариста в кафе). Пастель −30 %, без прикмет і бликів.
  barysta: {
    name: 'Бариста', role: 'масовка', masovka: true,
    code: 'Т3-Б4-В0-Д2-П2-Г1-Р3-НЖ7-З0-Н1-Ф0-А7(чашка, фартух)-К(пастель)-Ч2-У0-О0-Ір6 · Пс1 Бр1 Рт1',
    t: 3, fit: 2, skin: SKIN, skinFaceHex: SKIN_HEX,
    top: 0x8fbab8, cuff: 'rolled', apron: 0xd6ccb8, accent: 0xe6dccb,
    bottom: 'pants', bottomColor: 0x8a8f99,
    hair: { style: 'spiky', light: 0xc8c4c0, dark: 0x8e8a86 },
    face: { ir: 6, ps: 1, br: 1, rt: 1 },
    poses: { L: 'hip', R: 'phone' },
    details: [{ type: 'cup', side: 'R', side_s: -1 }],
  },
};
