// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  tretia: wt('третя'), badorvyi: wt('бадьорий'), desiat: wt('десять'), tilky: wt('тільки'), prylazhe: wt('приляже'), piat: wt("п'ять"), vecheri: wt('вечері'),
  telefon: wt('телефон'), odne: wt('одне'), druhe: wt('друге'), tretie: wt('третє'), telefon2: wt('телефон', 1), padaie: wt('падає'), oblychchia: wt('обличчя'),
  zasynaie: wt('засинає'), prokynuvsia: wt('прокинувся'), temno: wt('темно'), hodynnyku: wt('годиннику'), vosmu: wt('восьму'), prospav: wt('проспав'), robotu: wt('роботу'),
  sorochka: wt('сорочка'), shkarpetky: wt('шкарпетки'), zubna: wt('зубна'), kliuchi: wt('ключі'), vikno: wt('вікном'), vechir: wt('вечір'), vosmu2: wt('восьму', 1),
  vechora: wt('вечора'), vecheriu: wt('вечерю'), prospav2: wt('проспав', 1), son: wt('сон'), rakhuie: wt('рахує'), ovets: wt('овець'), vivtsi: wt('вівці'),
  rakhuiut: wt('рахують'), yoho: wt('його'), yizhak: wt('їжак-терка'), spyt: wt('спить', 1), prylih: wt('приліг'), piat2: wt("п'ять", 1),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['він', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'зі', 'до', 'о', 'це', 'ж', 'як', 'про', 'що', 'його', 'ще', 'для', 'та', 'але', 'вже', 'пів']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
// холодний початок: третя ночі на дивані → перемотка → «десять годин тому»; кільце — на «він рахує овець»
const RW0 = TM.desiat - 0.1, RW1 = TM.desiat + 0.45, RING_T = TM.rakhuie;
