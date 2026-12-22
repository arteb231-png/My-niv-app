# Script: story, rules, attention (Dec 2026)

Visuals without a well-written script are worth little. Write and check the script **before** characters, voice or camera. `tools/script_check.py` lints the script JSON against the rules below and ends with `SCRIPT: OK`.

Sources for the platform facts: [vidIQ, Shorts algorithm 2026](https://vidiq.com/blog/post/youtube-shorts-algorithm/), [ByteCap, Shorts retention](https://www.bytecap.io/research/youtube-shorts-retention-benchmarks) and [Virvid, looping structure](https://virvid.ai/blog/looping-structure-shorts-retention-2026).
- YouTube shows "viewed vs swiped away", and the first 1–3 s decide it.
- A loop or replay counts as a new view (since 31 March 2025).
- 13 s and 60 s Shorts did best in a 35-billion-view study. The best length is the shortest one that delivers the idea.
- Third-party targets for Shorts under 30 s: over 70 % still watching after 3 s, over 60 % completion, a replay rate over 10 %.

Treat these numbers as rules of thumb. YouTube publishes no official "good retention" figure.

---

## 1. The premise comes first: one sentence

> **Who** wants **what**, **what** stops them, and **what flips** at the end.
> «Бабця прийшла по одну цибулину, продавець хоче впарити їй мішок, і в кінці мішок купує він сам — у неї.»

- **One** idea, **one** want, **one** twist. If you need "and also", you have two films.
- The twist must be **surprising and inevitable**: unexpected, yet obvious in hindsight because it was set up (a planted detail, a character trait).
- **Write the ending first.** Know the last line and the last image before you write the hook. That is also how you build the loop (§6).

## 2. Length and pace

| Format | Length | Lines | Use |
|---|---|---|---|
| Micro-gag | 8–15 s | 2–4 | one reversal, best for loops |
| **Standard** | **18–35 s** | 5–9 | setup, escalation, twist, payoff |
| Mini-story | 40–60 s | 9–16 | 2 escalations plus a twist; needs a mid-film re-hook |

- Ukrainian narration runs at **2.2–3.0 words/s**. A calm narrator speaks about 2.4; above 3.2 nobody keeps up.
- **One line is one shot, 1.5–4 s.** A line over **12 words** or over **4.5 s** gets split.
- **A change every 2–4 s**: a new shot, new information, a new action or a sound. Never more than 4 s without a change. This is the "pattern interrupt".

## 3. The hook: first 1–2 seconds

The first frame and the first words must make swiping away harder than staying. Start **in the middle** of the conflict, never with an introduction.

| Hook type | Example (UA) |
|---|---|
| Conflict already happening | «Стій. Це було останнє морозиво.» |
| The ending first (flash-forward) | «Через хвилину мішок купить продавець. У бабці.» then the story of how it happened |
| Impossible or absurd image | the granny carries a sack bigger than the stall; the line: «Вона прийшла по одну цибулину.» |
| A question the film answers | «Як продати мішок людині, яка прийшла по одну цибулину?» |
| Stakes or a number | «У Петра було 10 секунд, щоб продати мішок.» |
| Contradiction | «Найкращий продавець базару сьогодні програв бабці.» |

**Never open with:**
- «Привіт», «Сьогодні», «У цьому відео», «Жила-була», «Одного разу» (too slow);
- a logo, an establishing shot without action, a character walking in from nowhere.

**Visual hook:** the strongest image of the film is in frame 0, already moving. Use the punchline pose, the problem or the absurd thing. `vo.py` and `script_check.py` warn when the hook line runs longer than 2.5–3 s.

## 3a. Hook bank: 12 formulas, write 10, keep the best

**Don't write one hook. Write 10, score them, keep the best.** The first idea is almost always the weakest. Put all ten in the script under `"hooks"`. `script_check` checks that there are at least 10, that each has a score, and that line 1 is the top-scored one.

| # | Formula | Picture in frame 0 | Line (UA) |
|---|---|---|---|
| 1 | **The ending first** | the final image: the result without the cause | «Через хвилину мішок купить продавець. У бабці.» |
| 2 | **Impossible action** | a character does something absurd, already in motion | (granny carries a sack bigger than the stall) «Вона прийшла по одну цибулину.» |
| 3 | **Paradox / contradiction** | the strong one beaten by the weak one | «Найкращий продавець базару програв бабці.» |
| 4 | **Stop phrase inside the conflict** | a hand already reaching, a face in panic | «Стій! Це останнє морозиво.» |
| 5 | **Stakes plus a counter** | a timer or a number on screen | «10 секунд, щоб продати мішок.» |
| 6 | **A question the film answers** | the impossible task, visibly | «Як продати мішок тому, кому треба одна цибулина?» |
| 7 | **Wrong choice** | the character picks, the viewer already sees the trap | «Він обрав мішок. Дарма.» |
| 8 | **Roles reversed** | the weak one in the power position | «Тут бабця — продавець.» |
| 9 | **Reaction before the cause** | a shocked face; the cause off-screen | «Що вона щойно зробила?» |
| 10 | **Breaking a rule** | a sign «НЕ…» and someone doing exactly that | «Торгуватися заборонено. Бабця торгується.» |
| 11 | **Overheard mid-sentence** | two characters mid-argument | «…і тоді я продав їй мішок.» |
| 12 | **Strange number** | the number as an object or label | «Одна цибулина. Сто гривень.» |

**Score every hook 0–2 on five questions (max 10):**
1. Is the conflict **visible in frame 0**, with the sound off?
2. Is it **≤ 6 words** and **≤ 2 s**?
3. Does it open a **question that holds until the end** (what? how? why?)?
4. Is it **strange or a paradox**: something you don't see every day?
5. Does it promise the **payoff of this film**, not a different film?

Keep the highest score; on a tie, the shorter. A hook below 7 means the premise is weak: go back to §1, don't polish the words.

**Bad → good:**

| Bad (why) | Good |
|---|---|
| «Сьогодні бабця Галя пішла на базар.» (an intro; nothing happens) | «Бабця пішла по цибулину. Повернулася з грошима продавця.» |
| «Петро — найкращий продавець на базарі.» (a fact, no conflict) | «Найкращий продавець базару програв бабці.» |
| «Цікаво, що буде далі?» (an empty question; any film could say it) | «Як продати мішок тому, кому треба одна цибулина?» |
| a wide shot of the market, then a character walks in (no action in frame 0) | frame 0: a sack lands at the granny's feet, dust flies |

## 4. Structure (beat sheets)

Give every line a `beat`: `hook`, `setup`, `escalation`, `twist`, `payoff`, `button` or `loop`.

**Standard 25–30 s:**

| % of film | Beat | What happens |
|---|---|---|
| 0–8 % | **hook** | conflict or question in 1–2 s |
| 8–25 % | **setup** | who wants what; plant the detail the twist will use |
| 25–60 % | **escalation ×2–3** | each attempt is bigger, linked by **but / therefore**, never "and then" |
| 60–85 % | **twist** | the reversal; the punch word is the **last word** of the line |
| 85–100 % | **payoff / button** | a reaction shot plus one short line that lands it; ideally loops to the hook |

**Micro 10–15 s:** hook (problem) → one attempt → twist → button. **Mini 45–60 s:** add a **re-hook** at about 50 %, a new question or a raised stake («Але це був ще не кінець.» is the weak version; better is a new obstacle), then a second escalation.

**But/therefore rule** (Trey Parker & Matt Stone): beats linked by «але» or «тому» drive the story forward; beats linked by «і потім» are a list. `script_check` counts «і потім / а потім / потім».

## 5. Holding attention all the way

**The user's rule book (rules 1, 2 and 4; `script_check` checks them):**
- **The first frame is already the story.** Frame 0 shows a strange action or a paradox. No intro, logo, titles, end cards or calls to action anywhere in the film.
- **Word = frame.** Every important noun, number or verb is on screen at the moment it sounds, from −0.1 to +0.3 s. Put those words in the line's `"show"` list and say in `action` how we see them (a prop, a sign, a thought bubble, a counter, a gesture). In `story.js`, land the composition, the prop or the overlay on `TL.word(line, word)` minus 3 frames.
- **Density.** A beat (an expression, a prop, a detail) every 0.5–1.5 s; a new composition every 1.5–3.5 s; never more than 5 s on one composition without new information. Write the beats into `action` as separate clauses (`;` or `,`): `script_check` counts them against the line length.

- **Open loop:** ask or imply a question early and answer it late. «Хто тут продавець?» is answered by the twist. Keep at least one question open until 80 %.
- **Micro-payoffs every 5–8 s:** a small laugh, a reveal or a reaction, so the viewer gets paid before the big payoff.
- **Escalate in threes:** attempt 1 is small, 2 is bigger, 3 is absurd. The third gets the twist (rule of three).
- **Reaction shots are content:** after every punch, cut to the face that receives it (`reactionCut`). A reaction often gets the laugh, not the line.
- **No outro:** no «підписуйтесь», no thank-you, no logo card. The film ends 0.5–1 s after the punch. A call to action goes in the description.
- **Readable with the sound off:** every line has an `action` (what we SEE). Captions are on. The story must work in mute, and many people watch that way.

## 5a. The swipe test: through the eyes of a viewer

When the script is written, read it as a **tired viewer with the thumb already on the screen**. Cut the film into **2-second windows**. For every window, honestly answer one question: **"Do I swipe now?"**

- **"No"** must have a reason: a new question, a new action, a joke, a reveal, a raised stake. Write it into the line's `"swipe"` field: `"тримає: бабця підняла мішок однією рукою"`.
- **"Yes"** or **"nothing new"** means: cut the window, merge it into the next one, or add a visual beat. Never leave it.
- The usual killers: explaining what the picture already shows; introducing a character by name; a pause without action; a second line saying the same thing; the end coming after the punch.

`script_check` warns when a line has no `swipe` reason, or when the reason says «так», «гортаю» or «нічого». The question is asked for **every** line, the hook too: "would I stay for the second second?"

## 6. The loop ending (rewatches count as views)

Combine at least two of these:
1. **Verbal callback:** the last line repeats a key word of the hook, or answers its question.
2. **Visual match:** the last frame matches the first (same place, same angle, same pose), so the restart feels seamless.
3. **Sound carries on:** the ambience runs across the loop point with no silence; mux keeps the bed to the last frame.
4. **Open question close:** the last line asks what the first line seems to answer.

No black frame, no freeze frame and no long goodbye at the end.

## 7. Comedy mechanics

- **Setup → punch:** the setup builds an expectation and the punch breaks it. **The punch word goes last** («...купив він сам. **У бабці.**»).
- **Comic pause:** 0.3–0.6 s of silence before the punch (`"pause":0.45` on the setup line). After the punch, give the laugh room with a reaction shot.
- **Reversal of roles:** the seller sells to himself, the student teaches the teacher, the cat walks the owner.
- **Misdirect:** lead the viewer to the obvious ending, then take the second most likely one.
- **Callback:** a detail from the setup returns as the punch. Planted and paid off.
- **Deadpan:** the narrator states the absurd calmly. Polishchuk's voice suits dry irony better than shouting.
- **Specific beats generic:** «одну цибулину», not «овочі»; «мішок картоплі на 40 кг», not «багато».

## 8. Dialogue and narration

- **Spoken, short, concrete.** Under 12 words per line and one thought per line. Read it aloud: if you stumble, the voice will too.
- **Narrator or character, decided per line** with `"speaker":"narrator"` or `"speaker":"halia"`.
  - **Narrator lines:** nobody's mouth moves. Use `talkTrack(T,{speaker:'halia'})`, never a narrator line, on a character.
  - **Character lines:** first person, in that character's voice. Give each character a voice with `"voices":{"narrator":"hIe25X4hL68hNwSL41Ll","halia":"<voice id>"}` in the script. `vo.py` picks the voice per speaker.
- **Subtext:** characters rarely say what they want directly; the narrator can say what they won't.
- **Every line moves the conflict.** If a line can be cut and the story still works, cut it.
- **Ukrainian:** write numbers as words; check stress in the pronunciation report; avoid tongue-twister clusters; use v4 audio tags (`"tags":"[laughs]"`) for performance, not as decoration.

## 9. Visual writing: the action column

Every line has an `action`: one sentence of what we see, written for the camera and the animator.

```json
{"id":"twist","beat":"twist","speaker":"narrator","text":"Через хвилину мішок купив він сам. У бабці.","pause":0.4,
 "action":"Бабця простягає мішок назад, Петро відраховує їй гроші; реакція — Петро крупно, фейспалм"}
```
- **One key image per line.** If an action needs two images, it needs two lines or a cut.
- Each **escalation** step is visibly bigger: a bigger prop, a wider gesture, more people looking.
- The **twist** and the **payoff** each get a hard cut (a reaction or a push-through, `docs/CAMERA.md`).

## 10. Workflow

1. **Premise** in one sentence (§1), then the **ending** line and image.
2. **Ten hooks** from the bank (§3a), each scored 0–10; the best one becomes line 1 and the frame-0 image.
3. The **beat sheet** (§4), then lines with `beat`, `speaker`, `action`, `pause`.
4. The **swipe test** (§5a): a reason in `swipe` for every line; rewrite or cut every window that gets «так».
5. `python3 tools/script_check.py scripts/<name>.json`, fixed until `SCRIPT: OK` (warnings are judgement calls).
6. A **table read** with real timing and no cost: `python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --silent`. Check the total length and where each beat lands.
7. **Punch-up pass:**
   - Is the first frame the strongest image?
   - Does the punch word come last?
   - Is there a reaction after every punch?
   - Can any line be cut?
   - Does the last line call back to the first?
8. Only then make the voice (ElevenLabs) and go on to characters and the scene.

## 11. Script JSON fields (all optional except `id`, `text`)

| Field | Meaning |
|---|---|
| `id` | the shot id used by `story.js` (`TL.shot(id)`) |
| `text` | the spoken line |
| `beat` | `hook`, `setup`, `escalation`, `twist`, `payoff`, `button` or `loop` |
| `speaker` | `narrator` or a character name; drives `talkTrack(T,{speaker})` and the per-speaker voice |
| `action` | what we see: for the animator, the camera and the sound-off check; one clause per visual beat |
| `show` | words of the line that must be visible when they sound (rule «слово = кадр»): `["мішок","дорожче"]` |
| `pause` | seconds of silence after the line (0.3–0.6 before a punch) |
| `tags`, `speed`, `voice_id` | ElevenLabs performance (`[laughs]`, `[whispers]`…), speed, a voice for one line |
| top level `voices` | `{"narrator": id, "<speaker>": id}` |
| `swipe` | the swipe-test answer for the line: what keeps the viewer (§5a) |
| top level `hooks` | ≥ 10 candidate hooks: `[{"f":3,"text":"…","score":9}, …]` (formula number, line, score 0–10; §3a) |
| top level `premise` | the one-sentence premise (§1); `script_check` shows it |
| top level `target` | target length in seconds |

`vo.py` copies `speaker`, `beat`, `action` and `show` into the timing JSON, so `story.js` can read them (`T.phrases[i].beat`).
