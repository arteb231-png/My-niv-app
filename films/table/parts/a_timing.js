// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  zemletrus: wt('землетрус'), prybrav: wt('прибрав'), stoli: wt('столі'), try: wt('три'), vyrishyv: wt('вирішив'), prybraty: wt('прибрати'), desiat: wt('десять'),
  stoli2: wt('столі', 1), chashka: wt('чашка'), chashku: wt('чашку'), pomyty: wt('помити'), rakovyni: wt('раковині'), hora: wt('гора'), znachyt: wt('значить'), vse: wt('все'),
  hubka: wt('губка'), nova: wt('нова'), shafi: wt('шафі'), shafi2: wt('шафі', 1), khaos: wt('хаос'), rozibraty: wt('розібрати'),
  shafi3: wt('шафі', 2), korobka: wt('коробка'), odne: wt('одне'), albom: wt('альбом'), usi: wt('усі'), albomy: wt('альбоми'),
  foto2: wt('фото', 2), pyat: wt("п'ять"), stolom: wt('столом'), tak2: wt('таким', 1), brudnym: wt('брудним'),
  dlia: wt('для'), polytsia: wt('полиця'), dlia2: wt('для', 1), dryl: wt('дриль'), dryl2: wt('дриль', 1), susida: wt('сусіда'), susid: wt('сусід'), rozmovamy: wt('розмовами'),
  desiata: wt('десята'), use: wt('усе'), pidlozi: wt('підлозі'), zate: wt('зате'), chystyi: wt('чистий'), yizhak: wt('їжак-терка'), duzhe: wt('дуже'), zadovol: wt('задоволений'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['він', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'зі', 'до', 'о', 'це', 'ж', 'як', 'про', 'що', 'його', 'ще', 'для']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
// холодний початок: кульмінація → перемотка → «три години тому»
const RW0 = TM.try - 0.1, RW1 = TM.try + 0.45;
