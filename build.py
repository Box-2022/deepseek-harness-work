#!/usr/bin/env python3
"""Rebuild the rainy-corner Sculta model and every distributable.

    python3 build.py

Concatenates the hand-written modules under src/sculta/ (in filename order)
into dist/rainy-corner.sculta, then asks the Sculta CLI to build, validate
(strict watertight check) and export the whole multi-part scene in one pass:

    dist/rainy-corner.glb      glTF 2.0 scene for the Three.js viewer
    dist/rainy-corner.stl      3D-print mesh
    dist/rainy-corner.3mf      3D-print scene with parts
    dist/rainy-corner.step     analytic B-Rep CAD
    dist/preview.png           Sculta studio iso render
    dist/blueprint.svg         dimensioned 3-view blueprint

Sculta is not vendored. By default this invokes `sculta` from PATH; if it is
not installed it falls back to `npx -p sculta-3d@0.4.7 sculta`. Override the
binary with the SCULTA_BIN environment variable.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src" / "sculta"
DIST = ROOT / "dist"

SCULTA_PACKAGE = "sculta-3d@0.4.7"


def sculta_command() -> list[str]:
    override = os.environ.get("SCULTA_BIN")
    if override:
        return [override]
    local = shutil.which("sculta")
    if local:
        return [local]
    npx = shutil.which("npx")
    if npx:
        return [npx, "--yes", "-p", SCULTA_PACKAGE, "sculta"]
    sys.exit(
        "Sculta CLI not found.\n"
        "Install it with `npm install -g sculta-3d@0.4.7` (or make `npx` "
        "available), or point SCULTA_BIN at the binary."
    )


def main() -> int:
    modules = sorted(SRC.glob("*.sculta"))
    if not modules:
        sys.exit(f"No Sculta modules found in {SRC}")

    DIST.mkdir(exist_ok=True)
    bundle = DIST / "rainy-corner.sculta"
    bundle.write_text(
        "\n".join(
            [f"# --- {path.name} ---\n" + path.read_text(encoding="utf-8") for path in modules]
        ),
        encoding="utf-8",
    )
    print(f"Bundled {len(modules)} modules -> {bundle.relative_to(ROOT)}")

    glb = DIST / "rainy-corner.glb"
    stl = DIST / "rainy-corner.stl"
    threemf = DIST / "rainy-corner.3mf"
    step = DIST / "rainy-corner.step"
    preview = DIST / "preview.png"
    blueprint = DIST / "blueprint.svg"

    cmd = [
        *sculta_command(),
        "eval",
        "--strict",
        "--scene",
        "--out",
        str(glb),
        "--out",
        str(stl),
        "--out",
        str(threemf),
        "--out",
        str(step),
        "--render",
        str(preview),
        "--draw",
        str(blueprint),
        "--view",
        "iso",
        "--size",
        "1600",
        str(bundle),
    ]

    started = time.monotonic()
    result = subprocess.run(cmd, cwd=ROOT)
    elapsed = time.monotonic() - started
    if result.returncode != 0:
        print(f"Sculta exited with code {result.returncode}", file=sys.stderr)
        return result.returncode

    missing = [p for p in (glb, stl, threemf, step, preview, blueprint) if not p.is_file()]
    if missing:
        for path in missing:
            print(f"Missing output: {path}", file=sys.stderr)
        return 1

    print(f"Built {len(modules)} modules for the scene in {elapsed:.1f} s")
    for path in (glb, stl, threemf, step, preview, blueprint):
        print(f"  {path.relative_to(ROOT)}  {path.stat().st_size / 1024:,.0f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
