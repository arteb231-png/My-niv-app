"""The sound of ../usb-vakhter (same effects on the same events, same music) with the American voice."""
from pathlib import Path

_from = Path(__file__).resolve().parent.parent / "usb-vakhter"
_code = (_from / "mix.py").read_text(encoding="utf-8")
for _a, _b in (('HERE / "sfx"', f'Path({str(_from)!r}) / "sfx"'), ('put("dive", 4.95, -12)', 'put("dive", T("who", 0) + 0.06, -12)')):
    assert _a in _code, _a
    _code = _code.replace(_a, _b)
exec(compile(_code, str(_from / "mix.py"), "exec"))
