# Custom UI example

A complete replacement Home that shows the FreeTitan API, the Home hook
handshake, and a keyboard/remote focus grid. It uses three files:

- `index.html`: the layout. It loads `/custom-ui.js` and `/style.css` and
  `/app.js` from the same directory.
- `style.css`: layout, glass shelf, focus lift, and the token gate.
- `app.js`: reads `/api/settings`, `/api/catalog`, `/api/state`, `/api/caps`,
  and `/api/launcher/weather`, then launches apps and switches inputs.

The files are served from `/swdl/freetitan/custom-ui/` by the server when
that directory has `index.html`. Nothing else in FreeTitan changes. The
built-in `/setup/`, `/remote/`, `/admin/`, `/api/`, `/backgrounds/`, and
`/phi-hook.js` routes keep working.

## Preview in a browser

Run the daemon on a workstation against a TV, or serve the files from a
local web server and edit the API calls to point at `http://127.0.0.1:8088`.
The page needs the FreeTitan API for settings and apps. On a LAN browser it
shows the access-code gate once; on the TV's loopback it signs in without a
code.

## Deploy to the TV

```sh
python3 tools/deploy_custom_ui.py --host <TV_IP> examples/custom-ui
```

Reload Home on the TV. The server checks the directory on every request, so
no reboot or rebuild is needed.

Check and remove it:

```sh
python3 tools/deploy_custom_ui.py --host <TV_IP> --status
python3 tools/deploy_custom_ui.py --host <TV_IP> --remove
```

Removing the directory or its `index.html` restores the built-in Home.

## Make it yours

Copy this folder, change `style.css`, `app.js`, and `index.html`, and deploy
it again. Keep the Home hook protocol from
[Custom UI](../../docs/guides/custom-ui.md) in mind:

- `/custom-ui.js` sends `ready` and `alive` to the hook automatically.
- D-pad and OK events reach your page as normal key events.
- String key codes and the Home key go back to the hook; the helper exposes
  `FreeTitan.sendKey()`.
- The hook sends `hello`, `shown`, `hidden`, `home`, `key`, and `backdrop`
  events to your page; the helper re-emits them as `freetitan:*` events.

See [Custom UI](../../docs/guides/custom-ui.md) for the full contract and
[Customise FreeTitan](../../docs/guides/customize.md) for the rest of the
settings and source layers.
