"""The cover of ../usb-vakhter in English; the words stay in the upper third, clear of the Shorts interface."""
from pathlib import Path

_from = Path(__file__).resolve().parent.parent / "usb-vakhter" / "cover.py"
_code = _from.read_text(encoding="utf-8")
for _a, _b in (('"ЧОМУ USB", 158', '"WHY USB", 176'), ('"НЕ ЛІЗЕ?", 196', '"NEVER FITS", 168')):
    assert _a in _code, _a
    _code = _code.replace(_a, _b)
exec(compile(_code, str(_from), "exec"))
