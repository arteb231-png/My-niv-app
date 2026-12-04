// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  fontan: wt('фонтан'), polahodyv: wt('полагодив'), shist: wt('шість'), kran: wt('кран', 1), kapav: wt('капав'), pidkrutyt: wt('підкрутить'), piat: wt("п'ять"),
  pidkrutyv: wt('підкрутив'), kapaie: wt('капає'), znachyt: wt('значить'), rozibraty: wt('розібрати'), prokladka: wt('прокладка'), stara: wt('стара'), novoi: wt('нової'),
  mahazyn: wt('магазин'), nei: wt('не', 1), znovu: wt('знову'), mahazyn2: wt('магазин', 1), znovu2: wt('знову', 1), ta2: wt('та', 1), video: wt('відео'), sorok: wt('сорок'),
  kytai: wt('китайською'), perekryv: wt('перекрив'), netoi: wt('не', 3), perekryv2: wt('перекрив', 1), pizno: wt('пізно'), znyzu: wt('знизу'), postukaly: wt('постукали'),
  susid: wt('сусід'), mokryi: wt('мокрий'), vyklykaly: wt('викликали'), maistra: wt('майстра'), maister: wt('майстер'), dvi: wt('дві'), hotovo: wt('готово'),
  teper: wt('тепер'), kapaie2: wt('капає', 1), susid2: wt('сусід', 1), yizhak: wt('їжак-терка'), vidro: wt('відро'), pro: wt('про'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['він', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'зі', 'до', 'о', 'це', 'ж', 'як', 'про', 'що', 'його', 'ще', 'для', 'та', 'але', 'вже']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
// холодний початок: фонтан → перемотка → «шість годин тому»; кільце — на «не той кран»
const RW0 = TM.shist - 0.1, RW1 = TM.shist + 0.45, RING_T = TM.netoi + 0.55;
