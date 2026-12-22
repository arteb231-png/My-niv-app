import base64
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np

from engine import voice
from engine.animation import mood, walk
from engine.camera import Shot, metrics
from engine.characters import _clear, measure, pose
from engine.characters.presets import CharacterSpec, cast, face, load, merge_spec
from engine.characters.presets import hero as lead
from engine.checks import _contacts
from engine.core import V
from engine.scene import Scene


class TestEngine(unittest.TestCase):
    def test_alignment(self):
        alignment = dict(
            characters=list("Hi!  A"),
            character_start_times_seconds=[0, 0.1, 0.2, 0.3, 0.4, 0.5],
            character_end_times_seconds=[0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
        )
        with TemporaryDirectory() as tmp, patch.object(voice, "_api") as api:
            path = Path(tmp)
            api.return_value = {"audio_base64": base64.b64encode(b"sample"), "alignment": alignment}
            voice.synthesize(path, "Hi!  A", "demo", "model", 1.0)
            self.assertEqual(api.call_args.args[0], "text-to-speech/demo/with-timestamps")
            self.assertEqual(
                json.loads((path / "words.json").read_text()),
                [dict(w="Hi!", s=0, e=0.3), dict(w="A", s=0.5, e=0.6)],
            )
            api.return_value = {"words": [dict(text="Hi", type="word", start=0, end=0.2)]}
            voice.transcribe(path, path / "voice.mp3", "Hi!")
            self.assertEqual(json.loads((path / "words.json").read_text())[0]["w"], "Hi!")
            self.assertEqual((path / "voice.mp3").read_bytes(), b"sample")
            alignment["characters"].pop()
            with self.assertRaises(ValueError):
                voice._words(alignment)

    def test_overlapping_words(self):
        with self.assertRaises(ValueError):
            voice._validate([dict(w="One", s=0, e=0.5), dict(w="two", s=0.4, e=0.9)])

    def test_plant_and_slip(self):
        shot = Shot("follow", 0, [(0, (0, 1.5, 6), (0, 1.5, 0), 55), (1, (1, 1.5, 6), (1, 1.5, 0), 55)])

        def drift(animate):
            scene = Scene(1, [shot], lambda m: None, animate)
            rows = _contacts(scene, shot, scene.frames())
            self.assertTrue(any(row["held"] for row in rows))
            return max(max(r["toe_px"], r["heel_px"]) for r in rows)

        for hero in cast:
            for run in (True, False):
                self.assertLess(drift(lambda m, t: walk(m, t, hero, V(0, 0, 0), 1.4, running=run)), 2)
        self.assertGreater(drift(lambda m, t: pose(m, t, lead, V(t, 0, 0))), 2)

    def test_spec_rules(self):
        c = merge_spec({"clothes": {"top": {"type": "hoodie", "color": "#808080"}}})["clothes"]
        self.assertEqual(c["top"]["dark"], "#55535e")
        self.assertEqual(c["top"]["pattern"], {})
        self.assertEqual(c["bottom"]["type"], "shorts")
        kid = load({"name": "Kid", "head": {"shape": "egg"}})
        self.assertEqual(kid.name, "Kid")
        self.assertEqual(lead.remix("Bare", accessories=[]).data["accessories"], [])
        with self.assertRaises(ValueError):
            CharacterSpec("x", '{"head": {"shape": "triangle"}}')
        half = face({"happy": 0.5})
        self.assertAlmostEqual(half[2], 0.5)

    def test_hands_stay_out_of_clothes(self):
        for who in cast:
            b = measure(who)
            for x in (0.0, 0.05, 0.1):
                for y in (-0.2, 0.0, 0.2):
                    q = _clear(who, V(x, y, 0.0), 1, 0.0, 0.045)
                    self.assertGreaterEqual(np.hypot(q[0], q[2]), min(b.width, 1) * 0.05)

    def test_mood_is_smooth(self):
        track = [(0, "neutral"), (1, "laugh"), (2, "sad")]
        rows = np.array([face(mood(t, track)) for t in np.arange(0, 3, 1 / 30)])
        self.assertLess(np.abs(np.diff(rows, axis=0)).max(), 0.6)
        self.assertEqual(face(mood(1.6, track)), face("laugh"))
        self.assertEqual(face(mood(0.5, track, blinks=(0.5,)))[16], 1)

    def test_cut_and_static_camera(self):
        keys = [(0, (1, 2, 6), (0, 1, 0), 55), (2, (1, 2, 6), (0, 1, 0), 55)]
        scene = Scene(2, [Shot("one", 0, keys), Shot("two", 1, keys)], lambda m: None, lambda m, t: None)
        self.assertEqual(scene.frames("two"), range(30, 60))
        self.assertAlmostEqual(metrics(scene.shot(30), np.arange(30, 60) / 30)["isolated_jerk_pct"], 0)
