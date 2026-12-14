// Склад фільму «Вагон, який чекає». Стиль В. Кольори — вхід рушія під ACES (не еталон):
// шкіра #f8d09a замість #f3e4c5, темні (L* < 35) світліші на крок (#1f2a55 → #44559a).
const SKIN = 0xf8d09a, SKIN_HEX = '#f8d09a';

export const CAST = {
  // ГОЛОВНА. Холодна домінанта (темно-синя форма).
  providnytsia: {
    name: 'Провідниця', role: 'головна',
    code: 'Т3-Б4-В5(форменний жакет)-Д2-П2-Г4-Р2-НЖ4(0,6)-З1-Н1-Ф0-А4/6/8(бейдж, свисток, хустка)-К(#1f2a55)/#d8403a-Ч6(каштановий)-У(кашкет з козирком)-О0-Ір2 · Пс1 Бр3 Рт3, вії',
    t: 3, fit: 2, skin: SKIN, skinFaceHex: SKIN_HEX,
    top: 0x44559a, collar: 'lapel', top2: 0x3a4a88, inner: 0xfaf6ee, cuff: 'turn', cuffColor: 0xd8b04a, accent: 0xfaf6ee,
    bottom: 'skirt', bottomColor: '#3e4e8e', skirtLen: 0.6, flare: 1.04, beltColor: 0x2a1d17,
    hair: { style: 'bob', light: 0x8a4a2a, dark: 0x5a2c18 },
    hat: { type: 'cap', light: 0x4a5ba0, dark: 0x2f3c74, band: 0xd8403a },
    face: { ir: 2, ps: 1, br: 3, rt: 3, lashes: true },
    poses: { L: 'down', R: 'down' },
    details: [
      { type: 'buttons', n: 3, x: -0.13, y: 1.72, step: 0.15, latun: true },
      { type: 'buttons', n: 3, x: 0.13, y: 1.72, step: 0.15, latun: true },
      { type: 'badge', x: -0.24, y: 1.88 },
      { type: 'tie', color: 0xd8403a },
      { type: 'whistle', side: 'R' },
    ],
  },
  // ГОЛОВНИЙ. Тепла домінанта (бордове пальто), рудий чуб, гірчичний шарф у смугу.
  pasazhyr: {
    name: 'Пасажир', role: 'головний',
    code: 'Т2-Б2-В5(пальто)-Д4-П2-Г4-Р2-НЖ7-З1-Н1-Ф1(смуги на шарфі)-А3/7(шарф, валіза)-К(#9c2f4a)/#f2c230-Ч1(рудий, чубчик)-У0-О4(веснянки)-Ір5 · Пс2 Бр4 Рт2',
    t: 2, fit: 2, skin: SKIN, skinFaceHex: SKIN_HEX,
    top: 0x9c2f4a, top2: 0x7e2238, cuff: 'turn', cuffColor: 0x7e2238, accent: 0xf1e6cf,
    coat: { len: 0.55, flare: 1.14 },
    scarf: { color: '#f2c230', stripe: '#1f2a55' },
    bottom: 'pants', bottomColor: 0x5c626e, shoe: 0x5a2a1c,
    hair: { style: 'fringe', light: 0xd0642a, dark: 0x9a3e1a },
    face: { ir: 5, ps: 2, br: 4, rt: 2, freckles: true, browColor: '#8a3a18' },
    poses: { L: 'down', R: 'down' },
    details: [
      { type: 'buttons', n: 3, x: 0.1, y: 1.62, step: 0.16, latun: true },
      { type: 'watch', side: 'L' },
      { type: 'suitcase', side: 'R', color: 0x2a9d9b },
    ],
  },
};
// варіант для фіналу: без валізи, два стаканчики чаю
CAST.pasazhyrCups = {
  ...CAST.pasazhyr, poses: { L: 'hold', R: 'hold' },
  details: [CAST.pasazhyr.details[0], CAST.pasazhyr.details[1], { type: 'paperCup', side: 'L' }, { type: 'paperCup', side: 'R' }],
};
