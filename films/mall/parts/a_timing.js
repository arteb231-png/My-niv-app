// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  zaikhav: wt('заїхав'), posylku: wt('посилку'), piat: wt("п'ять"),
  parkovka: wt('парковка'), zona: wt('зона'), zhovtyi: wt('жовтий'), zapam: wt("запам'ятав"), mayzhe: wt('майже'),
  poshtomat: wt('поштомат'), mapa: wt('мапа'), vy: wt('ви'), de: wt('де'), tut2: wt('тут', 1), movchyt: wt('мовчить'),
  eskal: wt('ескалатор'), eskal2: wt('ескалатор', 1), znovu: wt('знову'), fontan: wt('фонтан'), fontan2: wt('фонтан', 1), vpiznaye: wt('впізнає'),
  zapakh: wt('запах'), odna: wt('одна'), bulochka: wt('булочка'), strashno: wt('страшно'), bulochka2: wt('булочка', 1), kava: wt('кава'), chergoyu: wt('чергою'),
  rozprodazh: wt('розпродаж'), minus2: wt('мінус', 1), sorochka: wt('сорочка'), teper: wt('тепер'), deshevshe: wt('дешевше'),
  masazhne: wt('масажне'), sprobuyte: wt('спробуйте'), sprobuvav: wt('спробував'), sorok: wt('сорок'),
  prokynuvsya: wt('прокинувся'), telefon: wt('телефон'), druzhyna: wt('дружина'), devyat: wt("дев'ять"),
  posylku2: wt('посилку', 1), zabrav: wt('забрав'), useredyni: wt('усередині'), yizhakterka: wt('їжак-терка'), zamovl: wt('замовлений'),
  tsoho: wt('цього'), yizhak: wt('їжак'), pamyataye2: wt("пам'ятає", 1),
  a: wt('а'), mashyna: wt('машина'), minus3: wt('мінус', 2), zeleny: wt('зелений'), zdayetsya: wt('здається'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['він', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'до', 'о', 'це', 'ж', 'як', 'де', 'яка', 'його', 'ще']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }

