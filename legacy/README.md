# Legacy — pre-Sculta edition

This folder keeps the original hand-written Three.js implementation of *Rainy Corner* as a historical reference. **Nothing here is part of the current build**; the new viewer lives in [the project root](../index.html) and is built from [the Sculta sources](../src/sculta).

## What is here

| Path | What it was |
| --- | --- |
| [`viewer/index.html`](viewer/index.html), [`viewer/main.js`](viewer/main.js), [`viewer/style.css`](viewer/style.css) | The old 4,147-line procedural Three.js viewer (no on-screen UI, staged opening animation, free orbit, first-person store visit) |
| [`viewer/vendor/`](viewer/vendor) | Its bundled Three.js r170 UMD build and classic OrbitControls |
| [`viewer/snippets/`](viewer/snippets) | Working fragments used while the old `main.js` was assembled |
| [`rainy-convenience-store.html`](rainy-convenience-store.html) | The old single-file, fully offline build (can be opened directly) |
| [`tools/`](tools) | Old build / screenshot / interaction test scripts. They assumed the pre-archive paths, so treat them as read-only history |
| [`screenshots/`](screenshots) | Old development captures (orbit, first-person, assembly steps, …) |

## Running the old version

With the project static server running (`python3 server.py` from the project root), open:

```
http://127.0.0.1:8123/legacy/viewer/index.html
```

or directly open [`rainy-convenience-store.html`](rainy-convenience-store.html) in a browser.

Old controls: drag to orbit, wheel to zoom, `R` replay assembly; `F` or double-click to enter first-person (WASD / arrow keys, Shift to run, mouse look, `F`/`Esc` to leave). The new viewer intentionally drops first-person walking and adds an on-screen dock, three camera presets, rain levels and URL parameters.

Only the two vendor script paths in [`viewer/index.html`](viewer/index.html) were adjusted after the move to this folder. All other legacy files are unchanged.
