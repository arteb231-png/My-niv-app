# 2 · Voice and word times

All sounds and voices are made with ElevenLabs: speech, effects, ambience and music. What the engine synthesizes is only a draft.

```
Use the animation-engine skill. Make the voice for stories/<name>/script.json with ElevenLabs, every speaker with their own
voice, and get the word timestamps in the same call. Save words.json with each word, its start and its end. Check for missing or overlapping words
and show me the times of "<key word>" and "<other key word>". Then the voice is locked.
```

The narrator is Leonid Polishchuk (`hIe25X4hL68hNwSL41Ll`) with the model `eleven_v4`. Finished lines are kept, so a second run pays only for changed lines.
Own recording instead: `...use my recording <file> and its matching word times <words.json>.`
ElevenLabs' free plan gives 10,000 credits a month: https://try.elevenlabs.io/m7d07a0chdsb (affiliate link).
Tip: a tag such as `[fast-paced]` in the `tags` of a line gives a quicker read without speeding up the audio.
