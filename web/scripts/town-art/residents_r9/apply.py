"""R9 — pasang ulang warga gaya baru ke atlas town_crisis setelah `gen-town-art.mjs crisis` (dipanggil assets:phase10).
Kit skill pixel-art hanya ada di mesin GD (.claude/skills/pixel-art, di-gitignore): bila tidak ada, beri peringatan dan lanjut."""
import subprocess
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
repo = here.parents[3]
skill = repo / ".claude" / "skills" / "pixel-art"
town = repo / "web" / "public" / "assets" / "environment" / "town"
if not (skill / "kit" / "construct.py").exists():
    print("R9 PERINGATAN: kit skill pixel-art tidak ditemukan; sel warga krisis tetap figur kode lama. Atlas town_residents tidak terpengaruh.")
    sys.exit(0)
subprocess.run([sys.executable, "-I", str(here / "patch_crisis.py"), str(town)], cwd=skill, check=True)
