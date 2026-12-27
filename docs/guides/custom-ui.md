# Full custom UI

FreeTitan lets you replace the entire Home UI with your own HTML, CSS, and
JavaScript. You keep the server, API, setup wizard, phone remote, admin page,
HomeKit bridge, and recovery path, and you control everything the TV draws at
`/` and `/launcher`. Coding is expected. A browser and a text editor are
enough for the first version.

The repository ships a working example in
[`examples/custom-ui/`](https://github.com/abbguslof/freetitan/tree/main/examples/custom-ui).

## How it works

Put your UI in `/swdl/freetitan/custom-ui/` on the TV. The directory lives on
the persistent `/swdl` bind mount, beside `rootfs.sqsh` and `data.img`, so a
rootfs rebuild or data-image update leaves it alone.

| Request | Served from |
| :--- | :--- |
| `GET /` and `GET /launcher` | `custom-ui/index.html` when it exists, else the built Home. |
| `GET /?default=1` and `GET /launcher?default=1` | Always the built Home, even when a custom UI exists. |
| Any other `GET` path | The matching file in `custom-ui/` when it exists, else the same path in the built dashboard. |
| Server routes | Always the server: `/api/`, `/admin/`, `/ui/`, `/fonts/`, `/backgrounds/`, `/phi-hook.js`, `/custom-ui.js`, `/tvapp`, `/api/tvapp`, `/launcher/icon`, `/launcher/titan-icon`, and `/launcher/wallpaper`. |

The built dashboard still supplies `/setup/`, `/remote/`, `/icons/`, and
`/wallpapers/` unless your custom directory has a file at the same path. You
can override those pages too by adding `setup/index.html` or
`remote/index.html`, or leave them alone and only replace Home.

The server checks `custom-ui/index.html` on every request. Deleting the file
or the directory restores the built Home immediately. No restart or image
rebuild is needed.

## Start from the example

```sh
cp -R examples/custom-ui my-ui
$EDITOR my-ui/index.html my-ui/style.css my-ui/app.js
python3 tools/deploy_custom_ui.py --host <TV_IP> my-ui
```

Reload Home on the TV. The deploy tool packs the directory, pushes it over the
root shell on `:2323` with SHA-256 verification, and swaps it into place. It
keeps the previous copy as `/swdl/freetitan/custom-ui.prev`.

Check or remove it:

```sh
python3 tools/deploy_custom_ui.py --host <TV_IP> --status
python3 tools/deploy_custom_ui.py --host <TV_IP> --remove
chroot /tmp/freetitan-root /bin/sh /etc/freetitan/freetitan-init check
```

`freetitan-init check` prints `custom ui: present` or `custom ui: absent`.
`--remove` moves the directory to `custom-ui.removed-<timestamp>` so you can
restore it later. Delete that copy when you no longer need it.

To upload by hand from the TV root shell, `scp` or `nc` files into
`/swdl/freetitan/custom-ui/` with an `index.html` at the top. The path is the
same inside and outside the chroot.

## The Home hook contract

The Home hook loads `/launcher` inside an iframe over the TV's native UI and
expects the page to keep it alive. `/custom-ui.js` implements the handshake
for you. Include it before your own script:

```html
<script src="/custom-ui.js" defer></script>
```

It does three things:

- Sends `{src: "cactarium-launcher", type: "ready", info: {w, h}}` when the
  page is ready, then `{src: "cactarium-launcher", type: "alive"}` every 2
  seconds while the page is in the iframe.
- Re-emits messages from the hook as `freetitan:*` DOM events:
  `freetitan:hello`, `freetitan:shown`, `freetitan:hidden`,
  `freetitan:home`, `freetitan:key`, and `freetitan:backdrop`.
- Exposes `window.FreeTitan` with `api()`, `on()`, `post()`, `sendKey()`,
  `token()`, `setToken()`, and `ready()`.

The hook requires `ready` within 3.5 seconds and an `alive` message within 9
seconds. If either misses, the hook falls back to the stock Home. Keep
`/custom-ui.js`, or send the same messages yourself.

### Events from the hook

| Event | Detail | When |
| :--- | :--- | :--- |
| `hello` | `v`, `caps`, `visible` | The hook accepted the `ready` message. |
| `shown` | `reason` | Home came to the front. Refresh lists here. |
| `hidden` | none | Home went behind an app or the stock UI. |
| `home` | none | Home was pressed while the page was already visible. Move focus to the first tile. |
| `key` | `ev`, `keyCode`, `key` | The hook forwarded a remote key that reached its document. |
| `backdrop` | `on` | A native TV page opened over Home, or closed. |

### Keys and focus

The TV remote sends arrow and OK keys as normal DOM key events in the iframe.
Handle them in your page. When the TV browser delivers string key codes such
as `VK_HOME` or `VK_BACK`, forward them back to the hook so volume, Home, and
native menus keep working:

```js
window.addEventListener("keydown", function (event) {
  if (window.FreeTitan.frame && typeof event.keyCode === "string") {
    window.FreeTitan.sendKey(event.type, event.keyCode, event.key, event.repeat);
    return;
  }
  // handle ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Enter, Escape here
});
```

A single Home press shows or focuses Home. A double Home press loads the
built-in default Home at `/launcher?default=1`, even when a custom UI is
installed. It does not reset settings or move the custom UI away. Keep a clear
focus state for every remote-reachable control.

## Use the API

The custom page is served from the same origin as the API. Use
`FreeTitan.api(path, options)`:

```js
const settings = await FreeTitan.api("/api/settings");
const catalog = await FreeTitan.api("/api/catalog");
await FreeTitan.api("/api/launch", { method: "POST", body: { id: "netflix" } });
```

The helper parses JSON, adds `Content-Type: application/json` for object
bodies, and sends `X-Cactarium-Token` when a code is stored. It reads a
`?token=<CODE>` query parameter into local storage and sets `err.unauthorized`
on a 401 so you can show an access-code form. The TV's own browser runs on
loopback and is trusted without a code. A desktop or phone browser on the LAN
needs the code once.

The routes and fields are in the
[configuration reference](../reference/configuration.md). The API is internal
to the FreeTitan web apps and can change between releases; pin your UI to the
FreeTitan version you tested.

## Layout and assets

- Put all assets in the custom directory. Paths like `/style.css`,
  `/app.js`, and `/img/logo.png` resolve from it first.
- Keep assets small. The TV browser is Chromium 92 on the stock firmware.
  Avoid `color-mix()`, container queries, view transitions, and other features
  newer than Chrome 92.
- Use `100vw` and `100vh` or other responsive units so the page fits 1080p and
  smaller screens.
- Locally, serve the files with any static server and point the API calls at
  the TV, or run the daemon on a workstation. On the TV the page runs from
  `http://localhost:8088/` inside the hook iframe.
- Respect `prefers-reduced-motion` for animation. The TV draws at 60 Hz; avoid
  continuous full-screen animation when nothing changes.

## Security and recovery

The custom UI is static files served by the FreeTitan server. It cannot change
the server binary, boot hook, or firewall rules. It runs in the TV browser
with the same API access as the built Home. A LAN browser needs the access
code. Do not put tokens, credentials, or pairing data in the files you share.
Review a custom UI you download from someone else the way you would review
any code that can control your TV.

To return to the built-in Home:

1. Press Home twice on the TV remote, or choose **Go to default Home** in TV
   Settings or the phone remote. The hook loads the built-in default Home once
   without resetting settings or moving the custom UI.
2. To reset the Home defaults and disable the custom UI, open `/remote/`, expand
   **Default Home**, and choose **Reset default Home**. From the built Home,
   the same button is in TV Settings under **Default Home**. Confirm the
   warning. Both call `POST /api/home/reset`. The server resets the Home
   accent, clock, dock order, background, and weather, and moves
   `/swdl/freetitan/custom-ui/` to `custom-ui.removed-<timestamp>`.
3. If the custom UI overrides `/remote/` too, run
   `python3 tools/deploy_custom_ui.py --host <TV_IP> --remove`.
4. Reload Home. Keep the USB autoroot stick and the toolkit restore path as
   your fallback.

The built-in `/setup/`, `/remote/`, `/admin/`, and `/api/` stay available
unless your custom directory overrides the same static path. Even then, the
server routes still work and the root shell can remove the directory.

## Build on the server source instead

A custom UI directory replaces the Home drawing layer while the server stays
the same. If you want to change the server, API, auth, or HomeKit behaviour,
edit `daemon/` and `ui/` and rebuild the image. See
[Customise FreeTitan](customize.md) and [Dev setup](dev-setup.md) for that
path.
