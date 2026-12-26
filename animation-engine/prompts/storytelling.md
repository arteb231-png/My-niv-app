# 1 · Story (director)

Paste into Claude Code or Codex, change the idea:

```
Use the animation-engine skill. Idea: <who wants what, what stops them, what flips at the end>.
Write the last line and the last picture first. Then write ten hooks from the hook bank, score each one, and build the script on the best.
35-50 seconds, one place, one take, every obligatory rule. Save stories/<name>/script.json and fix it until `python -m engine script` passes.
Show me the ten hooks with their scores, the lines and the swipe test. Mark what is fact and what we invented. Stop at the script.
```

`python -m engine script stories/<name>/script.json` checks everything on this page. Once the voice exists it uses the real times.

No idea yet? [`story-templates.md`](story-templates.md) has 24 ready plots that follow these rules.

## The four obligatory rules

They hold for every film. `script` FAILs without them, and nothing is voiced or drawn before `SCRIPT PASS`. Do not relax them on your own.

1. **35-50 seconds, no water.** About 85-115 words in 12-16 short lines. Every sentence moves the story: if the film still works without it, cut it. A line may not repeat an earlier one.
2. **The hook throws the viewer into the scene.** In the first 2-3 s we see an absurd, contrasting or unexpected scene: **an action plus an illogical detail in frame 0**. Name that detail in `odd`, and describe it in `action`. Never open with a question such as «Що, якби…», «Чи знали ви…», «Уявіть…», "What if…": show the strange thing or state it as a fact.
3. **Fast rhythm.** Every 2-4 s there is a new framing, a new visual action or a new micro-turn. No pause is longer than 0.6 s. A line longer than 4 s needs two actions. In one take the framing changes by moving the camera: a push to the face, a pull back, a reveal behind someone.
4. **Contrast holds, the answer waits.** Build the film on one contrast or small mystery: *everybody does A, one hero does B. Why?* Write it in `contrast`: `all`, `hero`, `why`. Raise the question in the hook, give a wrong guess or a new obstacle in every escalation, make it sharpest in the twist, and keep the answer and the punchline (`payoff`) for the **last 3 seconds**. Nothing before may give the answer away; read the script once only for that.

[`example-script.json`](example-script.json) passes all four: a kozak carries his door through the village. Learn the structure from it, do not film it again.

## Rules

- **One premise sentence:** who wants what, what stops them, what flips. One idea, one twist. The ending is written first.
- **Frame 0 is already the story:** a strange action or a paradox, in motion. No intro, logo, titles, end card or call to subscribe.
- **No warm-up.** Never open with «Привіт», «Сьогодні», «У цьому відео», «Жила-була», «Одного разу», and never with a character's introduction.
- **A line** has up to 12 words.
- **Word = frame.** Every noun, number and strong verb is on screen when it is heard. List those words in `show`, and say in `action` how we see them.
- **Something new every 1.5 s:** a face, a prop, a detail. A new composition every 1.5-3.5 s, by moving the camera, not by cutting.
- **Beats are linked by «але» and «тому»,** never by «і потім».
- **The punch word is last,** after a pause of 0.3-0.6 s, followed by a reaction.
- **The end calls back to the start,** so the film loops. It stops 0.5-1 s after the punch.
- **One place, continuous time.** New things walk, fall or ring into the shot.

## Hook bank: write ten, keep the best

| # | Formula | Frame 0 | Line |
|---|---|---|---|
| 1 | The ending first | the result without its cause | «Через хвилину мішок купить продавець. У бабці.» |
| 2 | Impossible action | something absurd, already moving | «Вона прийшла по одну цибулину.» (and lifts a sack) |
| 3 | Paradox | the strong one beaten by the weak one | «Найкращий продавець базару програв бабці.» |
| 4 | Stop phrase | a hand reaching, a face in panic | «Стій! Це останнє морозиво.» |
| 5 | Stakes and a counter | a clock or a number | «Десять секунд, щоб продати мішок.» |
| 6 | Everybody does A, one does B | the crowd one way, the hero the other | «Усі тікають від дощу. Він несе парасолю корові.» |
| 7 | Wrong choice | the viewer sees the trap, the character does not | «Він обрав мішок. Дарма.» |
| 8 | Roles reversed | the weak one in charge | «Тут бабця — продавець.» |
| 9 | Reaction before the cause | a shocked face | «Що вона щойно зробила?» |
| 10 | Breaking a rule | a sign «НЕ…» and someone doing it | «Торгуватися заборонено. Бабця торгується.» |
| 11 | Overheard mid-sentence | two people in an argument | «…і тоді я продав їй мішок.» |
| 12 | Strange number | the number as an object or a price tag | «Одна цибулина. Сто гривень.» |

Score each hook 0-2 on five questions: (1) is the conflict visible in frame 0 without sound, (2) is it 6 words or fewer, (3) does it open a question
that holds to the end, (4) is it strange or a paradox, (5) does it promise the payoff of this very film. The best one becomes line 1.
Below 7 of 10 the premise is weak: change the premise, do not polish the words.

## Beats

| Part of the film | Beat | What happens |
|---|---|---|
| 0-8 % | `hook` | the conflict or the paradox |
| 8-25 % | `setup` | who wants what; plant the detail the twist will use |
| 25-70 % | `escalation` x3-6 | every attempt is bigger, the third is absurd; each gives a new wrong guess |
| 70-93 % | `twist` | the reversal that makes the question sharpest, without the answer |
| last 3 s | `payoff` | the answer, the punchline and the reaction in one short line that echoes the start |

For a film about a real fact, the escalation can hold the rival who looks smarter, and the twist shows the real mechanism with an everyday object.

## Swipe test

Read the script as a tired viewer with the thumb on the screen. For every line answer «гортаю далі?» in `swipe`: what keeps them there, a new question, an
action, a joke, a reveal. «Так», «нічого нового» and silence mean cut the line or give it something new. The command prints the answers in two-second windows.

## script.json

```json
{
  "premise": "Бабця прийшла по одну цибулину, продавець пхає їй мішок, і в кінці сам купує цей мішок у неї.",
  "contrast": {"all": "продавець завжди впарює більше", "hero": "бабця бере мішок і мовчить", "why": "вона одразу бачила, кому його продасть"},
  "voices": {"narrator": "hIe25X4hL68hNwSL41Ll", "halia": "<voice id>"},
  "hooks": [{"f": 3, "text": "Найкращий продавець базару програв бабці.", "score": [2, 2, 2, 2, 2]}],
  "phrases": [
    {"id": "hook", "beat": "hook", "speaker": "narrator", "text": "Найкращий продавець базару програв бабці.", "pause": 0.3,
     "action": "Кадр 0: бабця рахує гроші, продавець обіймає мішок; на фартуху «Найкращий продавець»", "odd": "продавець обіймає мішок", "show": ["продавець", "бабці"],
     "swipe": "тримає: як вона його обіграла?"}
  ]
}
```

`odd` belongs to the first line only: the illogical detail of frame 0. `speaker` is `narrator` (nobody's lips move) or a character, who needs an id in `voices`. `pause` is the silence after the line, `tags` (`"[laughs]"`) and `speed` direct the voice.
The same file works in stickman-ink-films.
