# Dashboard prototype

A static, dependency-free local home page used to answer two questions:

1. Can a local page be the home UI on this TV?
2. Does the native OSK or the browser IME work in it?

Tiles come from `config.json`. `app.js` handles D-pad/OK/BACK and exposes a
`window.localUI.dispatch(action)` bridge placeholder. Until a TV-side bridge
exists, actions are printed to the console and the status bar.

The search button opens an `<input>` to test the on-screen keyboard. Do not add
external fonts, scripts, or network calls; the page must work offline.

Build a bundle with:

```bash
python3 tools/deploy_swdl.py build --source src/dashboard --output dist/local-ui.tar.gz
```
