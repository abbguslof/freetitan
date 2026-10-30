# Dashboard prototype

A static, dependency-free local home page used to answer two questions:

1. Can a local page be the home UI on this TV?
2. Does the native OSK or the browser IME work in it?

Tiles come from `config.js`, a classic script that sets
`window.FREETITAN_CONFIG`. It is loaded with a `<script>` tag instead of
`fetch()` so the page works from `file://` without CORS. The page is branded
FreeTitan, shows the current date/time and "created by gulo", and includes the
`browser_ipc` object used by the TV offline launcher.

`app.js` handles D-pad/OK/BACK, including `keyCode` fallbacks. App tiles launch
through the native RPC at `ws://127.0.0.1:28001/jsonrpc`
(`setup.system.mqtt.open.app` / `setup.system.apps.openNetBrowser`); the launch
mapping is in `config.js`. Non-app actions still use
`window.localUI.dispatch(action)` or fall back to the status bar.

The search button opens an `<input>` to test the on-screen keyboard. Do not add
external fonts, scripts, or network calls; the page must work offline.

Build a bundle with:

```bash
python3 tools/deploy_swdl.py build --source src/dashboard --output dist/local-ui.tar.gz
```
