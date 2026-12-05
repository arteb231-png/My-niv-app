// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  usi: wt('усі'), ozhyly: wt('ожили'), marko: wt('марко'), okuliary: wt('окуляри'), bloknot: wt('блокнот'), sto: wt('сто'), zranku: wt('зранку'), tam: wt('там'),
  praprad: wt('прапрадід'), kozak: wt('козак'), kakao: wt('какао'), viknom: wt('вікном'), lytsar: wt('лицар'), pecherna: wt('печерна'), hoidalts: wt('гойдалці'),
  rymlianyn: wt('римлянин'), taksystom: wt('таксистом'), dorosli: wt('дорослі'), distav: wt('дістав'), zahadka: wt('загадка'), versiia1: wt('версія'),
  mahiia: wt('магія'), praprad2: wt('прапрадід', 1), virit: wt('вірить'), versiia2: wt('версія', 1), knopku: wt('кнопку'), znaishly: wt('знайшли'),
  versiia3: wt('версія', 2), proiekt: wt('проєкт'), rodovid: wt('родовід'), predkiv: wt('предків'), zahadav: wt('загадав'), khochu: wt('хочу'),
  liudy2: wt('люди', 1), zhaduvaly: wt('згадували'), odnochasno: wt('одночасно'), upershe: wt('уперше'), praprad3: wt('прапрадід', 2), my: wt('ми'),
  pamiataiut: wt("пам'ятають"), uvecheri: wt('увечері'), znykly: wt('зникли'), chashka: wt('чашка'), kakao2: wt('какао', 1), dopysav: wt('дописав'),
  spravu: wt('справу'), rozkryto: wt('розкрито'), prychyna: wt('причина'), pamiat: wt("пам'ять"),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['я', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'до', 'о', 'це', 'ж', 'як', 'по', 'що', 'бо', 'ту', 'ми', 'нас', 'теж', 'туди', 'свій', 'його', 'він', 'всі', 'усі']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
