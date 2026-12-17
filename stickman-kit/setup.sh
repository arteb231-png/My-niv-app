#!/usr/bin/env bash
# setup.sh — one-time install for the stickman-ink-films package (Linux / macOS; on Windows use WSL).
# Installs: three.js (npm), Python deps (playwright, Pillow, edge-tts), Playwright's headless Chromium, checks ffmpeg,
# then runs tools/doctor.py (renders one small test frame). Safe to re-run; skips what is already there.
#   ./setup.sh            normal install
#   SETUP_VENV=1 ./setup.sh   put Python deps into ./.venv (use .venv/bin/python3 afterwards)
set -uo pipefail
cd "$(dirname "$0")"
ok(){ printf '  \033[32mok\033[0m  %s\n' "$*"; }; warn(){ printf '  \033[33m!!\033[0m  %s\n' "$*"; }; die(){ printf '  \033[31mXX\033[0m  %s\n' "$*"; exit 1; }
echo "== stickman-ink-films setup"
PY=python3
command -v $PY >/dev/null || die "python3 not found (need 3.8+)"
command -v node >/dev/null && command -v npm >/dev/null || die "node + npm not found (need Node 18+): https://nodejs.org"
ok "python $($PY -V 2>&1 | cut -d' ' -f2), node $(node -v)"
# 1. three.js
if [ -f node_modules/three/build/three.module.js ]; then ok "three.js present"; else
  (npm ci --no-audit --no-fund 2>/dev/null || npm install --no-audit --no-fund) >/dev/null && ok "three.js installed" || die "npm install failed"; fi
# 2. Python deps
if [ "${SETUP_VENV:-0}" = 1 ]; then $PY -m venv .venv && PY=.venv/bin/python3 && ok "venv .venv"; fi
if $PY -c "import playwright, PIL" 2>/dev/null; then ok "playwright + Pillow present"; else
  $PY -m pip install -q -r requirements.txt 2>/dev/null || $PY -m pip install -q --user -r requirements.txt 2>/dev/null || \
  $PY -m pip install -q --user --break-system-packages -r requirements.txt || die "pip install failed (try: SETUP_VENV=1 ./setup.sh)"
  ok "playwright + Pillow installed"; fi
if $PY -c "import edge_tts" 2>/dev/null; then ok "edge-tts present (fallback voice)"; else
  ($PY -m pip install -q edge-tts 2>/dev/null || $PY -m pip install -q --user edge-tts 2>/dev/null || $PY -m pip install -q --user --break-system-packages edge-tts 2>/dev/null) \
    && ok "edge-tts installed (fallback voice)" || warn "edge-tts not installed: voice needs GEMINI_API_KEY, or films stay silent"; fi
# 3. headless Chromium for Playwright (skipped if STICKMAN_CHROMIUM points at an existing Chrome)
if [ -n "${STICKMAN_CHROMIUM:-}" ]; then ok "using STICKMAN_CHROMIUM=$STICKMAN_CHROMIUM"; else
  $PY -m playwright install chromium >/dev/null 2>&1 && ok "playwright chromium ready" || warn "playwright install chromium failed"
fi
# 4. ffmpeg
if command -v ffmpeg >/dev/null; then ok "ffmpeg $(ffmpeg -version | head -1 | cut -d' ' -f3)"; else
  if command -v apt-get >/dev/null; then (sudo -n true 2>/dev/null && sudo apt-get install -y -qq ffmpeg) || ([ "$(id -u)" = 0 ] && apt-get install -y -qq ffmpeg) || true
  elif command -v brew >/dev/null; then brew install ffmpeg || true; fi
  command -v ffmpeg >/dev/null && ok "ffmpeg installed" || warn "ffmpeg missing: install it (apt install ffmpeg / brew install ffmpeg). Frames still render; only mp4 encoding needs it."
fi
# 5. smoke test
$PY tools/doctor.py || {
  warn "doctor failed. On a bare Linux box Chromium may miss system libraries: run  sudo $PY -m playwright install-deps chromium  and re-run ./setup.sh"; exit 1; }
echo "== ready. Next: python3 tools/vo.py tools/vo_example.json --out out/demo_vo --target 14 ; python3 make_scene.py demo --chars hero,granny --setting kitchen --vo out/demo_vo_timing.json"
