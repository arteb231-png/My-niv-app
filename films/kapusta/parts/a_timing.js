// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  val: wt('валєрчік'), druh: wt('друг'), bolot: wt('болоті'), kapust: wt('капусточку'), tiop: wt('тьоп'), myst: wt('мистецтво'), petr1: wt('петрику'), snizh1: wt('сніжано'), khodit: wt('ходіть'),
  pershym: wt('першим'), prymchav: wt('примчав'), podyv: wt('подивився'), try: wt('три'), porozh: wt('порожня'), petr2: wt('петрику', 1), posolyv: wt('посолив'), zakrych: wt('закричав'),
  lyshe: wt('лише'), hyknuv: wt('гикнув'), bulo: wt('було'), dovelos: wt('довелося'), novu: wt('нову'), pryishla: wt('прийшла'), snizh2: wt('сніжана'), dopomozhu: wt('допоможу'),
  torkn: wt('торкнулася'), zamerzla: wt('замерзла'), teg: wt('теж'), navit: wt('навіть', 1), zamerz: wt('замерз'), val2: wt('валєрчік', 1), pokusht: wt('покуштував'), usmikh: wt('усміхнувся'),
  druzi: wt('друзі'), moroz: wt('морозиво'), petr3: wt('петрик', 2), dvi: wt('дві'), tiop3: wt('тьоп', 3), zapysav: wt('записав'), snizh3: wt('сніжана', 1), vybach: wt('вибачалася'),
  bo: wt('бо'), sekundy: wt('секунди'), kapustiane: wt('капустяне'), razom: wt('разом'), shedevr: wt('шедевром'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['я', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'до', 'о', 'це', 'ж', 'як', 'по', 'що', 'бо', 'ще', 'тут', 'він', 'його', 'дві', 'три']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
