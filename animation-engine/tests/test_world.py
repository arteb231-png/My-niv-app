import base64
import json
from pathlib import Path

import numpy as np
import pytest

from engine import moves, places, props, script, voice
from engine.animation import Route, sit
from engine.characters import pose
from engine.characters.presets import CHANNELS, ROLES, cast, hero, role
from engine.checks import blocked, clashes
from engine.camera import Shot, metrics
from engine.camera.moves import CAMERAS, film
from engine.core import Mesh, V, rot
from engine.effects import EFFECTS
from engine.kit import LABELS
from engine.lips import RATE, Lips
from engine.moves import MOVES, act


@pytest.fixture(autouse=True)
def _fresh_labels():
    LABELS.clear()  # every test is a film of its own


@pytest.mark.parametrize("name", props.CATALOG)
def test_prop_draws(name):
    _, draw, shown = props.CATALOG[name]
    m = Mesh()
    draw(m, V(3, 0, -2), 0.7, **shown)
    v = np.concatenate(m.v)
    assert np.isfinite(v).all()
    assert np.abs(v[:, :3] - V(3, 0, -2)).max() < 25


@pytest.mark.parametrize("name", places.PLACES)
def test_place_has_room_for_people(name):
    m = Mesh()
    spots = places.PLACES[name][0](m)
    assert len(spots) >= 3
    assert not clashes(m.solids)
    for spot, (x, y, z, yaw) in spots.items():
        q = Mesh()
        (sit if spot.startswith("seat") else pose)(q, 0.5, hero, V(x, y, z), yaw)
        assert not blocked(q, m.solids), spot


@pytest.mark.parametrize("name", places.ROUTES)
def test_a_large_place_can_be_crossed_in_one_take(name):
    """The walker meets nothing on the way and the camera behind goes through nothing."""
    m = Mesh()
    places.PLACES[name][0](m)
    walk = Route(places.route(name))
    assert walk.length > 70
    for t in np.arange(0, walk.end, 0.17):
        q = Mesh()
        walk.walk(q, t, hero)
        assert not blocked(q, m.solids), t
    keys = walk.camera(0, walk.end, **places.TOURS.get(name, {}))
    points = np.concatenate(m.v)[:, :3]
    when, eyes = [k[0] for k in keys], np.array([k[1] for k in keys])
    for t in np.arange(0, walk.end, 0.2):
        eye = np.array([np.interp(t, when, eyes[:, i]) for i in range(3)], np.float32)
        near = points[np.abs(points[:, 0] - eye[0]) < 0.55] - eye
        assert (np.abs(near).max(1) < 0.55).sum() < 5, (t, eye)
        for solid, o, yaw, w, d, h in m.solids:
            if solid == "bridge rail":  # it bends, its box is higher than the rail
                continue
            x, y, z = rot(yaw).T @ (eye - o)
            assert not (abs(x) < w and abs(z) < d and 0 < y < h), (t, eye)


def test_route_stops_and_goes_on():
    """A stop waits for the step to end: asked for at 2 s, both feet are down at 2.17 s."""
    walk = Route([(0, 0), (10, 0), (10, 10)], stops=((2, 1.5),))
    assert np.allclose(walk.at(2.3)[0], walk.at(3.5)[0])
    assert np.allclose(walk.at(walk.end)[0], (10, 0, 10), atol=0.45)  # whole steps only
    step = [np.linalg.norm(walk.at(t + 0.1)[0] - walk.at(t)[0]) for t in np.arange(0, walk.end, 0.1)]
    assert max(step) < 0.4


ROOT = Path(__file__).resolve().parents[1]


def test_seasons():
    for name in ("street", "park", "village", "embankment", "funfair", "castle", "mountains", "town", "big_village", "lake_park", "seaside", "fortress", "valley"):
        for season in ("autumn", "spring", "winter"):
            places.PLACES[name][0](Mesh(), season=season)


@pytest.mark.parametrize("spec", cast, ids=lambda s: s.name)
def test_nobody_hides_in_a_table(spec):
    q, m = Mesh(), Mesh()
    pose(q, 0.5, spec, V(0, 0, 0))
    props.table(m)
    assert blocked(q, m.solids)


@pytest.fixture
def lips(tmp_path, monkeypatch):
    sr = 16000
    t = np.arange(3 * sr) / sr
    loud = ((t > 0.5) & (t < 1.1)) | ((t > 1.8) & (t < 2.4))
    monkeypatch.setattr("engine.lips._voice", lambda *a: (0.3 * np.sin(2 * np.pi * 400 * t) * loud * (0.6 + 0.4 * np.sin(30 * t)), sr))
    (tmp_path / "voice.mp3").write_bytes(b"x")
    words = [dict(w="і", s=0.5, e=0.75, who="halia"), dict(w="о", s=0.85, e=1.1, who="halia"), dict(w="а", s=1.8, e=2.4, who="narrator")]
    (tmp_path / "words.json").write_text(json.dumps(words))
    return Lips(tmp_path / "scene.py")


def test_lips_follow_only_their_own_words(lips):
    quiet = lips(0.1, "neutral", "halia")
    assert set(quiet) == set(CHANNELS)
    assert max(lips(t, "neutral", "halia")["mouthOpen"] for t in np.arange(0.5, 1.1, 0.02)) > 0.5
    for who, t in (("petro", 0.7), (None, 0.7), ("halia", 2.0), (None, 2.0)):
        assert lips(t, "neutral", who) == quiet
    assert lips(0.62, "neutral", "halia")["mouthW"] > lips(0.98, "neutral", "halia")["mouthW"]
    mouth = np.array([lips(t, "happy", "halia")["mouthOpen"] for t in np.arange(0, 3, 1 / RATE)])
    assert np.abs(np.diff(mouth)).max() < 0.13


def _script(**changes):
    return dict(json.loads((ROOT / "prompts" / "example-script.json").read_text(encoding="utf-8")), **changes)


def _broken(data):
    return {name: level for level, name, _ in script.review(data)[3] if level != "ok"}


def test_good_script_passes():
    assert not _broken(_script())


def test_script_rules():
    data = _script()
    data["phrases"][0]["text"] = "Привіт, сьогодні я розкажу вам довгу історію про дуже хитру бабцю на великому базарі."
    data["phrases"][2]["swipe"] = "нічого нового"
    data["phrases"][4]["text"] = "Підпишіться, щоб не пропустити."
    data["phrases"][1]["speaker"] = "halia"
    data["hooks"] = data["hooks"][:4]
    bad = _broken(data)
    assert {k for k, v in bad.items() if v == "FAIL"} >= {"no slow opening", "no line where the viewer swipes away", "no goodbye and no call to subscribe"}
    assert {"ten scored hooks to choose from", "line 1 is the best hook", "every speaker has a voice"} <= set(bad)


@pytest.mark.parametrize(
    "change, rule",
    [
        (lambda d: d["phrases"].__delitem__(slice(2, 9)), "1 length 35-50 s"),
        (lambda d: d["phrases"].extend(d["phrases"][2:9]), "1 length 35-50 s"),
        (lambda d: d["phrases"][7].update(text=d["phrases"][5]["text"]), "1 every line moves the story"),
        (lambda d: d["phrases"][0].update(text="Що, якби козак ніс двері?"), "2 the film does not open with a question"),
        (lambda d: d["phrases"][0].update(text="What if a kozak carried a door"), "2 the film does not open with a question"),
        (lambda d: d["phrases"][0].update(text="А чи знали ви цього козака"), "2 the film does not open with a question"),
        (lambda d: d["phrases"][0].pop("odd"), "2 frame 0: an action and an illogical detail"),
        (lambda d: d["phrases"][1].update(action="Козак стоїть і дивиться"), "3 a change every 2-4 s"),
        (lambda d: d["phrases"][3].update(pause=1.2), "3 no pause over 0.6 s"),
        (lambda d: d.pop("contrast"), "4 contrast: everybody does A, the hero does B, why?"),
        (lambda d: d["phrases"][-2].update(beat="payoff"), "4 the answer comes in the last 3 s"),
    ],
)
def test_obligatory_film_rules(change, rule):
    data = _script()
    change(data)
    assert _broken(data).get(rule) == "FAIL"


def test_statements_are_not_questions():
    from engine import shorts

    for good in ("Стій! Куди ти поніс двері?", "Як козак, він носив двері.", "Чотири корови їдуть у трамваї.", "Уявний друг краде цибулю."):
        assert not (shorts.STOCK.search(shorts.plain(good)) or shorts.ASKS.search(shorts.plain(good))), good


def test_a_frozen_picture_is_noticed():
    from engine import shorts

    dark, light = bytes([20] * 200), bytes([90] * 200)
    assert shorts.still([dark] * 26 + [light] * 5, 0.2) == (pytest.approx(5.0), 0.0)
    assert shorts.still([dark, light] * 20, 0.2)[0] == 0


def test_finished_film_is_measured():
    from types import SimpleNamespace

    from engine.checks import _film

    data, busy = _script(), [bytes([20 + 60 * (i % 2)] * 100) for i in range(200)]
    words = [dict(w="двері", s=39.4, e=40, line="answer")]
    good = _film(SimpleNamespace(length=41.0, fps=30, audio_start=0), data, words, busy)
    assert good["passed"] and good["answer_before_end"] == pytest.approx(1.6)
    assert not _film(SimpleNamespace(length=61.0, fps=30, audio_start=0), data, words, busy)["passed"]
    assert not _film(SimpleNamespace(length=41.0, fps=30, audio_start=0), data, words, busy[:1] * 200)["passed"]


def test_two_voices_become_one_track(tmp_path, monkeypatch):
    import subprocess

    from engine.audio import ffmpeg

    tone = subprocess.run([ffmpeg(), "-v", "error", "-f", "lavfi", "-i", "sine=300:duration=1", "-f", "mp3", "-"], capture_output=True, check=True).stdout
    asked = []

    def api(path, payload):
        asked.append((path, payload))
        if path.startswith("text-to-speech"):
            raise voice.ModelRefused("not here")
        text = payload["inputs"][0]["text"]
        n = len(text)
        return dict(
            audio_base64=base64.b64encode(tone),
            alignment=dict(characters=list(text), character_start_times_seconds=[i / n for i in range(n)], character_end_times_seconds=[(i + 1) / n for i in range(n)]),
        )

    monkeypatch.setattr(voice, "_api", api)
    film = dict(voices=dict(halia="H"), phrases=[dict(id="a", text="Одну цибулину"), dict(id="b", speaker="halia", tags="[laughs]", text="Ні!", pause=0)])
    voice.perform(tmp_path, film)
    words = json.loads((tmp_path / "words.json").read_text(encoding="utf-8"))
    assert [(w["w"], w["who"], w["line"]) for w in words] == [("Одну", "narrator", "a"), ("цибулину", "narrator", "a"), ("Ні!", "halia", "b")]
    assert all(x["e"] <= y["s"] for x, y in zip(words, words[1:]))
    assert [c for c, _, _ in words[2]["c"]] == list("Ні!")
    assert [p["inputs"][0]["voice_id"] for path, p in asked if "dialogue" in path] == [voice.VOICE, "H"]
    count = len(asked)
    voice.perform(tmp_path, film)
    assert len(asked) == count  # paid lines are kept
    film["voices"] = {}
    with pytest.raises(ValueError, match="halia"):
        voice.perform(tmp_path, film)


def test_dressing_keeps_its_beds_bare():
    from engine.kit import Kit

    m = Mesh()
    places.lawn(Kit(m, V(0, 0, 0)), [(0, 0, 10, 4)], 300, x=12, z=(-8, 8))
    p = np.concatenate(m.v)[:, :3]
    assert len(p) > 500 and np.isfinite(p).all()
    roots = p[p[:, 1] < 0.02]
    assert not ((abs(roots[:, 0]) < 4.5) & (abs(roots[:, 2]) < 1.5)).any()


@pytest.mark.parametrize("name", ["leaves", "crown"])
def test_foliage_stays_round_its_centre(name):
    from engine.kit import Kit

    m = Mesh()
    getattr(Kit(m, V(1, 2, 3)), name)(0, 0, 0, 1.0, "#5fa544", *((80,) if name == "leaves" else ()))
    p = np.concatenate(m.v)[:, :3] - V(1, 2, 3)
    assert np.isfinite(p).all() and np.linalg.norm(p, axis=1).max() < 1.8


@pytest.mark.parametrize("name", places.PLACES)
def test_place_is_rich_but_light_enough_to_draw(name):
    from engine import quality

    got = quality.rate_place(places.PLACES[name][0])
    assert got["passed"], got
    assert got["triangles"] < (2_800_000 if name in places.ROUTES else 1_300_000)  # only what is in view is drawn of the large ones


def test_catalog_is_the_measure_for_new_things():
    from engine import quality

    plain = {"crosswalk", "tuft", "cloud", "round_table", "balloon", "heart"}  # flat or tiny in life too
    assert {n for n, (_, f, o) in props.CATALOG.items() if not quality.rate_prop(f, **o)["passed"]} <= plain


def test_quality_catches_a_plain_box():
    from engine import quality
    from engine.kit import Kit

    def crate(m, place, color="#aa7744"):
        Kit(m, place).box(0, 0.5, 0, 1, 1, 1, color)

    def yard(m):
        Kit(m, V(0, 0, 0)).box(0, 0, 0, 9, 0.1, 9, "#77aa55")

    assert not quality.rate_prop(crate)["passed"] and not quality.rate_place(yard)["passed"]
    crate.simple = True
    assert quality.rate_prop(crate)["passed"]
    space = {"__name__": "scene"}
    exec("def chest(m, place, k=1): pass\ndef _part(m, place): pass\ndef put(m, spot): pass\ndef need(m, place, k): pass", space)
    assert list(quality.own_props(space)) == ["chest"]


def _points(q):
    return np.concatenate(q.v)[:, :3] if q.v else np.zeros((0, 3))


@pytest.mark.parametrize("name", MOVES)
def test_move_suits_every_body(name):
    """No broken numbers, and nobody sinks into the ground."""
    for who in (hero, role("chef"), role("boy")):
        for t in (0.0, 0.35, 0.8, 1.3, 2.1, 2.8):
            q = Mesh()
            act(q, t, who, name)
            v = _points(q)
            assert np.isfinite(v).all()
            assert v[:, 1].min() > {"swim": -1, "fish": -0.45}.get(name, -0.13), (who.name, t)


@pytest.mark.parametrize("name", MOVES)
def test_move_has_no_jumps(name, monkeypatch):
    """Hands and head go on softly from one frame to the next. The body is not drawn, so all frames are quick to look at."""

    def bones(m, t, spec, o, yaw=0.0, lean=0.0, bank=0.0, bob=0.0, **_):
        axes = rot(yaw)
        head = np.asarray(o, float) + V(0, 1.39 + bob, 0) + axes @ V(1.3 * bank, 1.3, 1.3 * lean)
        m.bodies.append((0, o, head, []))
        return head, axes

    monkeypatch.setattr(moves, "pose", bones)
    old = None
    for t in np.arange(0, 3.2, 1 / 30):
        r = act(Mesh(), t, hero, name, hold=False)
        now = np.concatenate([r.a, r.b, r.head])
        assert np.isfinite(now).all()
        if old is not None:
            assert np.abs(now - old).max() < (0.85 if name == "throw" else 0.72), t
        old = now


def test_moves_join_without_a_jump():
    track = [(0, "stroll"), (1.5, "wave"), (2.6, "think"), (3.6, "jump"), (4.6, "facepalm"), (5.6, "stroll"), (6.8, "bow")]
    old = None
    for t in np.arange(0, 8, 1 / 60):
        r = act(Mesh(), t, hero, track)
        now = np.concatenate([r.a, r.b, r.head])
        if old is not None:
            assert np.abs(now - old).max() < 0.4, t
        old = now


@pytest.mark.parametrize("name", [n for g in ROLES.values() for n in g])
def test_role_draws(name):
    q = Mesh()
    pose(q, 0.5, role(name), V(1, 0, 2), 0.4)
    v = _points(q)
    assert np.isfinite(v).all()
    assert v[:, 1].min() > -0.13 and np.abs(v - V(1, 0, 2)).max() < 6


@pytest.mark.parametrize("name", EFFECTS)
def test_effect_draws_through_its_life(name):
    e = EFFECTS[name]
    drawn = 0
    for t in np.linspace(-0.2, (e.life or 4) + 0.3, 14):
        q = Mesh()
        q.eye = V(0, 2, 10)
        e.draw(q, V(0, 1, 0), t, **e.options)
        v = _points(q)
        assert np.isfinite(v).all()
        drawn += len(v) > 0
    assert drawn >= 3


@pytest.mark.parametrize("name", CAMERAS)
def test_camera_move_is_smooth(name):
    """Alone and between others, round a walking hero."""
    fast = CAMERAS[name].group == "fast"
    options = {"on": (4, 0, 1)} if name == "whip" else {}
    keys = film(0, [(2, "full"), (0.6 if fast else 3, name, options), (2, "hold"), (3, "push_in")], on=lambda t: (0.6 * t, 0, 0))
    shot = Shot("x", 0, keys, sd=0.3)
    got = metrics(shot, np.arange(0, 7, 1 / 30))
    assert got["isolated_jerk_pct"] < 5 and got["isolated_rotation_deg"] < 0.1
    assert got["rotation_step_degrees"] < (9 if fast else 3.2), got
    assert min(k[1][1] for k in keys) > 0.3


def test_vertigo_keeps_the_hero_in_size():
    from math import radians, tan

    size = [np.linalg.norm(np.subtract(k[1], k[2])[[0, 2]]) * tan(radians(k[3] / 2)) for k in film(0, [(3, "vertigo")])]
    assert max(size) / min(size) < 1.01


def test_plots_name_only_ready_pieces():
    import re

    text = (Path(__file__).parents[1] / "prompts/story-templates.md").read_text(encoding="utf-8")
    known = {*places.PLACES, *props.CATALOG, *MOVES, *EFFECTS, *CAMERAS, *(s.name for s in cast), *(n for g in ROLES.values() for n in g), *(g.group for g in CAMERAS.values())}
    known |= {"kozak", "granny", "hero", "teacher", "Shot", "engine.camera.moves", "python -m engine script", "storytelling.md"}
    assert not {w for w in re.findall(r"`([^`]+)`", text)} - known
