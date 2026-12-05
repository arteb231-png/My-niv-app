// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  lina: wt('ліна'), litsei: wt('ліцеї'), holovi: wt('голові'), sto: wt('сто'), maliuie: wt('малює'), spivaie: wt('співає'), tantsiuie: wt('танцює'), vyhaduie: wt('вигадує'),
  vdoma: wt('вдома'), uroky: wt('уроки'), posud: wt('посуд'), kimnata: wt('кімната'), nikhto: wt('ніхто'), dyvliatsia: wt('дивляться'), brata: wt('брата'),
  kubyk: wt('кубик'), kubyk2: wt('кубик', 1), aploduiut: wt('аплодують'), znaishla: wt('знайшла'), voleibol: wt('волейбол'), daleko: wt('далеко'), pizno: wt('пізно'),
  mama: wt('мама'), studiia: wt('студія'), tezh: wt('теж'), daleko2: wt('далеко', 1), pizno2: wt('пізно', 1), tato: wt('тато'), mohla: wt('могла'), ale2: wt('але', 1),
  zdalasia: wt('здалася'), yakshcho: wt('якщо'), pochnu: wt('почну'), tut: wt('тут'), hrebinets: wt('гребінець'), nich: wt('ніч'), maisterneiu: wt('майстернею'),
  kimnata2: wt('кімната', 1), stsenoiu: wt('сценою'), subotu: wt('суботу'), hirliandu: wt('гірлянду'), napysala: wt('написала'), kontsert: wt('концерт'),
  pershym: wt('першим'), bratt: wt('брат'), pryviv: wt('привів'), zaspivala: wt('заспівала'), vpershe: wt('вперше'), telefony: wt('телефони'), stil: wt('стіл'),
  lino: wt('ліно'), umiiesh: wt('умієш'), ya: wt('я'), zavzhdy: wt('завжди'), stseni: wt('сцені'), yakshcho2: wt('якщо', 1), hasny: wt('гасни'), svity: wt('світи'),
  yaskr: wt('яскравіше'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['я', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'зі', 'до', 'о', 'це', 'ж', 'як', 'про', 'що', 'ви', 'ще', 'для', 'та', 'бо', 'всі', 'він', 'її', 'теж', 'так', 'ти', 'тебе']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
const NIGHT0 = TM.nich - 0.1, NIGHT1 = TM.kimnata2 - 0.1;   // «ніч — майстернею»
