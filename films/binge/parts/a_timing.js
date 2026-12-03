// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  tilky: wt('тільки'), odnu: wt('одну'), pered: wt('перед'), dvadtsyat: wt('двадцять'),
  seriya: wt('серія'), naytsik: wt('найцікавішому'), nastupna: wt('наступна'), sama: wt('сама'), piat: wt("п'ять"), vstyh: wt('встиг'), chesno: wt('чесно'),
  druha: wt('друга'), tretia: wt('третя'), popkorn: wt('попкорн'), chypsy: wt('чипси'), terpinnia: wt('терпіння'),
  opivnochi: wt('опівночі'), ostannia: wt('остання'), pershiy: wt('першій'), tochno: wt('точно'),
  znyk: wt('зник'), khtos2: wt('хтось', 1), povernuvsia: wt('повернувся'), khtos3: wt('хтось', 2), bratom: wt('братом'), brat: wt('брат'), sobakoyu: wt('собакою'),
  chetvertiy: wt('четвертій'), spytav: wt('спитав'), vy: wt('ви'), yomu: wt('йому'), soromno: wt('соромно'), pered2: wt('перед', 1),
  natysnuv: wt('натиснув'), tak: wt('так'), shostiy: wt('шостій'), budylnyk: wt('будильник'), sezon: wt('сезон'), tezh: wt('теж'),
  vrantsi: wt('вранці'), druzhyna: wt('дружина'), serial: wt('серіал'), ne: wt('не', 1), pamyataye2: wt("пам'ятає", 1), yizhak: wt('їжак-терка'),
  dyvyvsia: wt('дивився'), chekaye: wt('чекає'), druhyi: wt('другий'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['він', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'до', 'о', 'це', 'ж', 'як', 'про', 'що', 'його', 'ще', 'ну']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
