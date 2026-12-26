import argparse
import importlib
import json
import os
import re
import runpy
import shutil
import subprocess
import sys
from pathlib import Path


def doctor():
    ok = True

    def report(item, success, detail, optional=False):
        nonlocal ok
        if not optional:
            ok &= success
        print(f"{item:<22} {'PASS' if success else 'WARN' if optional else 'FAIL':<5} {detail}")

    report("Python >= 3.10", sys.version_info >= (3, 10), sys.version.split()[0])
    for name in ("moderngl", "numpy", "scipy", "cv2", "PIL", "imageio_ffmpeg", "dotenv"):
        try:
            report(name, True, getattr(importlib.import_module(name), "__version__", "imported"))
        except Exception as e:
            report(name, False, e)
    try:
        import moderngl

        ctx = moderngl.create_standalone_context(require=330)
        report("OpenGL >= 3.3", True, ctx.info["GL_VERSION"] + " | " + ctx.info["GL_RENDERER"])
        ctx.release()
    except Exception as e:
        report("OpenGL >= 3.3", False, e)
    try:
        from .audio import ffmpeg

        exe = ffmpeg()
        subprocess.run([exe, "-version"], stdout=subprocess.DEVNULL, check=True)
        report("FFmpeg", True, exe)
    except Exception as e:
        report("FFmpeg", False, e)
    try:
        from .voice import key

        found = bool(key())
        report("ELEVENLABS_API_KEY", found, "present" if found else "optional for bundled examples", True)
    except ImportError as e:
        report("ELEVENLABS_API_KEY", False, e, True)
    return int(not ok)


def main():
    from .voice import MODEL, VOICE

    parser = argparse.ArgumentParser(prog="python -m engine")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("doctor")
    sub.add_parser("voices")
    sub.add_parser("sheet").add_argument("video", type=Path)
    p = sub.add_parser("script", help="Check a script before voice and render")
    p.add_argument("file", type=Path)
    p.add_argument("--rate", type=float, default=2.5, help="Words a second while there is no voice")
    p = sub.add_parser("catalog", help="Draw sheets of the cast, moves, effects, props and places")
    p.add_argument("names", nargs="*", help="cast, moves, effects, groups, props or places. Empty: everything")
    p.add_argument("--out", type=Path, default=Path("out/catalog"))
    p = sub.add_parser("quality", help="Compare new props and the place of a scene with the catalog")
    p.add_argument("dir", type=Path)
    sizes = {"draft": 540, "preview": 1080, "final": 2160}
    for cmd in ("new", "voice", "still", "render", "check"):
        p = sub.add_parser(cmd)
        p.add_argument("dir", type=Path)
        if cmd == "new":
            p.add_argument(
                "--from",
                dest="template",
                default="one-take",
                choices=["one-take", "talking-walk", "quick-test", "character-swap", "avalanche", "ready-kit"],
            )
        elif cmd == "voice":
            p.add_argument("--text", type=Path)
            p.add_argument("--script", type=Path, help="script.json: every speaker with their own voice")
            p.add_argument("--audio", type=Path, help="Send a recording to ElevenLabs for word times")
            p.add_argument("--voice", default=VOICE)
            p.add_argument("--model", default=MODEL)
            p.add_argument("--speed", type=float, default=1.0)
        elif cmd == "still":
            p.add_argument("--at", required=True, nargs="+", type=float)
        elif cmd == "render":
            p.add_argument("--quality", choices=sizes, default="draft")
            p.add_argument("--shot")
        else:
            p.add_argument("--video", type=Path)
    args = parser.parse_args()
    cmd = args.command
    if cmd == "doctor":
        return doctor()
    if cmd == "script":
        from .script import check as review

        spoken = args.file.with_name("words.json")
        return review(args.file, json.loads(spoken.read_text(encoding="utf-8-sig")) if spoken.exists() else None, args.rate)
    if cmd == "catalog":
        from .catalog import draw

        draw(args.names, args.out)
        return 0
    from .review import grid, save, sheet
    from .voice import _validate, perform, synthesize, transcribe, voices

    if cmd == "voices":
        for ident, name in voices():
            print(ident, name)
        return 0
    if cmd == "sheet":
        sheet(args.video)
        return 0
    folder = args.dir
    if cmd == "new":
        src = Path(__file__).resolve().parents[1] / "examples" / args.template
        folder.mkdir(parents=True, exist_ok=True)
        if (folder / "scene.py").exists():
            raise ValueError("Destination already has a scene.py")
        has_voice = any((folder / f).exists() for f in ("voice.mp3", "words.json"))
        for f in src.iterdir():
            include = (
                f.name in ("scene.py", "story.md", "brief.md", "script.json")
                or f.suffix == ".glsl"
                or (not has_voice and f.name in ("voice.mp3", "words.json"))
            )
            if include and not (folder / f.name).exists():
                shutil.copyfile(f, folder / f.name)
        print(folder)
        return 0
    if cmd == "voice":
        text = args.text.read_text(encoding="utf-8-sig") if args.text else None
        if args.script:
            perform(folder, json.loads(args.script.read_text(encoding="utf-8-sig")), args.voice, args.model, args.speed)
        elif args.audio:
            transcribe(folder, args.audio, text)
        elif text:
            synthesize(folder, text, args.voice, args.model, args.speed)
        else:
            parser.error("voice needs --script, --text or --audio")
        return 0
    import cv2 as cv

    from .export import render
    from .renderer import Renderer

    space = runpy.run_path(str(folder / "scene.py"))
    detail = True
    if cmd in ("quality", "check"):
        from . import quality

        detail = all(r["passed"] for r in quality.rate(space).values())
    if cmd == "quality":
        shown = quality.picture(space, folder / "out" / "new-props.jpg")
        if shown:
            print("Look at", shown, "| the last three are finished props to compare with")
        print("PASS" if detail else "FAIL: add parts, seams and small marks, see engine/SCENE_API.md")
        return int(not detail)
    scene = space["scene"]
    scenes = scene if isinstance(scene, dict) else {"": scene}
    if not scenes or any(name and not re.fullmatch(r"[\w-]+", name) for name in scenes):
        raise ValueError("Invalid variant names")
    words = _validate(json.loads((folder / "words.json").read_text(encoding="utf-8-sig")))
    out = folder / "out"
    cache = Path(os.environ.get("ENGINE_CACHE") or folder / ".cache")
    items = []
    results = {}
    for name, scene in scenes.items():
        dest = out / name
        dest.mkdir(exist_ok=True, parents=True)
        if cmd == "render":
            frames = scene.frames(args.shot)
        renderer = Renderer(scene, sizes[args.quality] if cmd == "render" else 540, words)
        try:
            if cmd == "still":
                for t in args.at:
                    if not 0 <= t <= scene.length:
                        raise ValueError(f"Time {t:g} outside [0,{scene.length:g}]")
                    f = min(round(t * scene.fps), scene.frames()[-1])
                    im = renderer.draw(f, still=True)
                    save(dest / f"frame-{f:05}.png", im)
                    items.append(
                        (f"{name} {t:g}s".strip(), cv.resize(im, (360, 640), interpolation=cv.INTER_AREA))
                    )
            elif cmd == "render":
                render(renderer, folder / "voice.mp3", frames, dest / (args.quality + ".mp4"), cache)
            else:
                from .checks import check

                video = args.video
                if video and len(scenes) > 1:
                    video = video.parent.parent / name / video.name
                story = folder / "script.json"
                story = json.loads(story.read_text(encoding="utf-8-sig")) if story.exists() else None
                results[name] = check(renderer, dest, video, story, words)
        finally:
            renderer.ctx.release()
    if items:
        if len(scenes) > 1:
            items = [item for i in range(len(args.at)) for item in items[i :: len(args.at)]]
        grid(items, out / "grid.jpg", len(scenes) if len(scenes) > 1 else 5)
    if results:
        from .checks import summarize

        return max(summarize(results, out), int(not detail))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError, RuntimeError, subprocess.CalledProcessError, KeyError) as exc:
        print(f"engine: {exc}", file=sys.stderr)
        sys.exit(1)
