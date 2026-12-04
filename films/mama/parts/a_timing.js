// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  zaishov: wt('зайшов'), vykhodyt: wt('виходить'), chotyry: wt('чотири'), sumkamy: wt('сумками'), chotyry2: wt('чотири', 1), zanese: wt('занесе'), khvylynku2: wt('хвилинку', 1),
  navit: wt('навіть'), kurtku: wt('куртку'), sidai: wt('сідай'), holodnyi: wt('голодний'), borshch: wt('борщ'), kotlety: wt('котлети'), varenyky: wt('вареники'), schud: wt('схуд'),
  potim: wt('потім'), chai: wt('чай'), pyrih: wt('пиріг'), novyny: wt('новини'), zhenyvsia: wt('женився'), rozluch: wt('розлучився'), kupyv: wt('купив'), kozu: wt('козу'),
  hlian: wt('глянь'), televizor: wt('телевізор'), vymknenyi: wt('вимкнений'), rozetky: wt('розетки'), nu: wt('ну'), antresoli: wt('антресолі'), banky: wt('банки'),
  mama: wt('мама'), smiietsia: wt('сміється'), davno: wt('давно'), deviatii: wt("дев'ятій"), zastibaie: wt('застібає'), bilia: wt('біля'), sumky: wt('сумки'),
  banky2: wt('банки', 1), ohirky: wt('огірки'), kotlety2: wt('котлети', 1), tyzhden: wt('тиждень'), zakhod: wt('заходь'), obitsiaie: wt('обіцяє'), sumtsi: wt('сумці'),
  yizhak: wt('їжак-терка'), mama2: wt('мама', 1), peredala: wt('передала'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['він', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'зі', 'до', 'о', 'це', 'ж', 'як', 'про', 'що', 'його', 'ще', 'для', 'хто', 'ти', 'раз']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
// холодний початок: двері о 21:00 → перемотка → «чотири години тому»
const RW0 = TM.chotyry2 - 0.1, RW1 = TM.chotyry2 + 0.45;
