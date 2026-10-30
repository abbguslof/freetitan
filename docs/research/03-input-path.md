# Input path

Status: **OPEN.** This is the next research area after the local UI proof.

## Known pieces

- Remote keys arrive through the Novatek input driver and `idtv`/`appmgr`
  event handling.
- The native UI has `pages/oskb/oskb.js` and `pages/oskb/oskb_number.js`.
- The Opera browser has `virtual_keyboard_v2.pak`, `browser_ui/imeui.html`, and
  `userjs/keyboard_event_key.user.js`.
- The browser logs `_handle_virtual_keyboard_input` and
  `hide_oskb_by_pressEnterButton`.
- `nvt.app.ini` has `enableKeyNotify=y` and `hotkey` entries (`f1=primevideo`,
  `f2=netflix`, `f3=demo1`).

## Questions

1. Does the native OSK send key events to a custom local page, or only to
   `idtv` pages?
2. Does the browser IME work on a local `file://`/`http://` page loaded in
   `nbrowser`?
3. Can a local page request the OSK with the same API the native pages use
   (`window` bridge / `browser_ipc`)?
4. Where is the focus/key event path for a non-`idtv` app? Can a small service
   inject keys with `uinput`/`/dev/input` if needed?
5. Which keys are safe to remap without breaking the native TV UI?

## Experiments

- Load a local page with an `<input>` and press OK/arrow keys. Observe whether
  the OSK appears and whether the input receives characters.
- Repeat in the native `idtv` page and in the browser page.
- Capture `ps`, `dmesg`, and the browser/app logs during the test.

Do not remap keys until the local UI and keyboard path is stable.
