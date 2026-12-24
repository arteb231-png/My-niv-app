"""Озвучення по ролях (ElevenLabs, eleven_v4, з часом кожної літери).

python voices.py РОЛЬ ДУБЛЬ...   -> takes/РОЛЬ_ДУБЛЬ.mp3 + .json; наявні дублі не перегенеровуються.
Репліки однієї ролі йдуть одним запитом, щоб голос не «стрибав», а потім ріжуться за часом літер.
"""
import base64, json, subprocess, sys
from pathlib import Path

HERE = Path(__file__).parent
CAST = {  # роль: (голос, назва, [(id репліки, текст із ремарками)])
    "o": ("hIe25X4hL68hNwSL41Ll", "Леонід Поліщук", [
        ("o1", "[dry] Лондон, тисяча шістсот перший. А це гість із майбутнього. [sarcastic] Він уже дивився."),
        ("o2", "[matter of fact] Актори тоді отримували тільки власні репліки. Це правда."),
        ("o3", "[dry] Помовчати він міг. [short pause] Але не хотів."),
        ("o4", "[nervous] Не дивіться туди. Там стіна."),
        ("o5", "[quietly] А за лаштунками сидів автор. Він дописував фінал. [dry] Щасливий."),
        ("o6", "[fast, amused] До речі, справжня ремарка Шекспіра. Можете перевірити самі.")]),
    "g": ("ndzBDh5VK0dFeOP73Guh", "Viacheslav Skoryk", [
        ("g1", "[theatrical, slowly] Бути… чи не бути…"),
        ("g2", "[stunned, quietly] Я… помру?"),
        ("g3", "[suspicious] А ці чого мовчать?"),
        ("g4", "[curious] Четверта?")]),
    "h": ("ndkD4dcASBvzWYPN7iJd", "Vladyslav", [
        ("h1", "[shouting] Не бути! Він помре в кінці!"),
        ("h2", "[excited, fast] Мама вип'є отруту! Дядька заколеш ти! Офелія втопиться!"),
        ("h3", "[shouting, breathless] Ромео теж помре! І Джульєтта! І Цезар! [casually] Ну, Цезаря всі знають!"),
        ("h4", "[casually] Вони з мого часу. Вони теж знають."),
        ("h5", "[proudly] Усі."),
        ("h6", "[nervous] Стривайте. [slowly] То це я їх убив?"),
        ("h7", "[confused] Який ведмідь?")]),
    "f": ("tsYZxMRqpm0LKWcugf1k", "Ostap", [
        ("f1", "[offended, deep voice] Мені обіцяли весілля."),
        ("f2", "[outraged] Усі?!")]),
    "s": ("v6Ctr0L6FRi13ze8To7G", "Mykola - Earthy, Expressive", [
        ("s1", "[tired, quietly] Повтори. [short pause] Хто помре?"),
        ("s2", "[awed, whispering] Геніально."),
        ("s3", "[calm, cold] Ти. [short pause] А підпишуся я."),
        ("s4", "[slowly, quietly, dictating to himself] Виходить. [short pause] За ним женеться ведмідь."),
        ("s5", "[quietly, cold] Оповідач замовкає."),
        ("s6", "[whispering] А глядач…"),
        ("s7", "[whispering, amused] Гортає далі.")]),
    "n": ("upV1WVQQOkwfYxJITYqG", "Horpyna", [
        ("n1", "[shouting, furious] Ми заплатили!")]),
}


def take(role, n):
    dest = HERE / "takes" / f"{role}_{n}"
    if dest.with_suffix(".mp3").exists():
        return f"є    {dest.name}"
    vid, _, lines = CAST[role]
    text = "\n\n".join(t for _, t in lines)
    body = dict(text=text, model_id="eleven_v4", seed=1000 + int(n), language_code="uk")
    p = subprocess.run(["curl", "-sS", "-m", "200", "-w", "\n%{http_code}", "-H", "xi-api-key: proxy", "-H", "Content-Type: application/json",
                        "-d", json.dumps(body), f"https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps"], capture_output=True, text=True)
    out, code = p.stdout.rsplit("\n", 1)
    if code != "200":
        return f"FAIL {dest.name} {code} {out[:300]}"
    d = json.loads(out)
    dest.with_suffix(".mp3").write_bytes(base64.b64decode(d["audio_base64"], validate=True))
    dest.with_suffix(".json").write_text(json.dumps(dict(text=text, alignment=d["alignment"]), ensure_ascii=False))
    return f"OK   {dest.name} {len(text)} літер"


if __name__ == "__main__":
    for n in sys.argv[2:]:
        print(take(sys.argv[1], n), flush=True)
