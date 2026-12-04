// ================= таймінг голосу =================
const WORDS = WORDS_RAW.filter((w) => !/^\[.*\]$/.test(w.text) && w.text !== '—');
const norm = (s) => s.replace(/[!?,.…:«»]/g, '').toLowerCase();
const wt = (text, nth = 0) => WORDS.filter((w) => norm(w.text) === text.toLowerCase())[nth].start;
const TM = {
  kiro: wt('кіро'), miro: wt('міро'), pryvit: wt('привіт'), tse: wt('це'), mykolai: wt('миколай'), pryishov: wt('прийшов'), unochi: wt('уночі'), spaly: wt('спали'),
  vse: wt('все'), chemni: wt('чемні'), dilylysia: wt('ділилися'), kashku: wt('кашку'), obiim: wt('обіймалися'), zazyrnit: wt('зазирніть'), podushky: wt('подушки'),
  podarunky: wt('подарунки'), kiry: wt('кіри'), miry: wt('міри'), pomichnyk: wt('помічник'), yizhachok: wt('їжачок'), tsukerky: wt('цукерки'), morkvu: wt('моркву'),
  snihovyka: wt('сніговика'), rostit: wt('ростіть'), shchaslyvymy: wt('щасливими'), liubit: wt('любіть'), zi: wt('зі'), kiro2: wt('кіро', 1), miro2: wt('міро', 1),
  zi2: wt('зі', 1), mykolaia: wt('миколая'),
};
const VEND = WORDS[WORDS.length - 1].end;
const FUNC = new Set(['я', 'на', 'у', 'в', 'і', 'й', 'не', 'за', 'а', 'з', 'зі', 'до', 'о', 'це', 'ж', 'як', 'про', 'що', 'ви', 'ще', 'для', 'та', 'тож', 'там', 'мій', 'мої']);
const SUBS = []; { let buf = []; for (const w of WORDS) { buf.push(w); if (FUNC.has(norm(w.text)) && buf.length < 3) continue; SUBS.push([buf[0].start - 0.05, buf.map((b) => b.text).join(' '), /!/.test(w.text) ? 1 : 0]); buf = []; } }
// ранок настає на «зазирніть під подушки»
const MORN = TM.zazyrnit - 0.15;
