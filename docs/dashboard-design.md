# Dashboard design

**Status: VERIFIED (static).** The approved look is implemented in
`design/variants/` and is the source for the custom rootfs dashboard.

This document is the visual and interaction contract for FreeTitan. If the
reference prototype and this document disagree, fix one of them; do not let
them drift. The visual contract below is the current one.

## Direction

**Cinema** is the chosen direction: a quiet, photo-led, remote-first home
surface. The reference points are Apple TV's restraint and focus behavior, not
its layout or branding.

The wallpaper provides the colour. The interface is neutral black glass, white
type, and one white focus ring. Nothing competes with the photograph.

The dashboard is local, offline, and has no cloud feed, recommendations, ads,
account prompts, or telemetry. App launch and native handoff belong to the
existing FreeTitan bridge, not to this document.

## Principles

1. **Photo first.** A full-bleed local photograph is the background. UI sits on
   a controlled scrim, never on raw image detail.
2. **One focus.** Exactly one item has focus. Focus is a white ring plus a
   small lift or scale. There is no coloured accent focus.
3. **No chrome.** No permanent navigation bar, no top menu, no logo mark, no
   dock labels. The content is the interface.
4. **No fake controls.** A control must read or write a real value. If the TV
   owns the value, use a native handoff row instead of a decorative slider or
   toggle.
5. **No transient notifications.** There is no toast layer. Actions navigate,
   change state visibly, or update a row inline. See [Notifications](#notifications).
6. **Remote first.** Every action is reachable with D-pad and Enter. Back
   closes the current panel. A mouse is not required.
7. **Fit the panel.** The design target is 1920x1080 with no scrolling on the
   home surface. Use paged panels for larger collections.

## Reference screens

### Home

![Cinema home](../design/variants/screenshots/cinema-home.png)

### Idle

![Cinema idle](../design/variants/screenshots/cinema-idle.png)

### All Apps

![All Apps](../design/variants/screenshots/cinema-allapps.png)

### Search

![Search](../design/variants/screenshots/shared-search.png)

### Ambilight

![Ambilight](../design/variants/screenshots/shared-ambilight.png)

## Screen anatomy

```text
┌──────────────────────────────────────────────────────────────┐
│ FreeTitan                         cycle  search  settings   │ 132
│ local dashboard                                   18:07      │
│                                                    Sat 31 Oct │
│                                                              │
│ APP                                                          │
│ Stremio                                                      │
│ Local streaming                                              │
│                                                              │
│                     [ five-icon dock ]                       │
└──────────────────────────────────────────────────────────────┘
```

The base grid is 1920x1080. Page padding is **84px** left and right, **64px**
top, and **56px** bottom. The topbar is **132px** tall. The title block sits at
**84px** from the left; in Cinema it ends **310px** from the bottom. The dock is
centred at the bottom with **56px** clearance.

### Home

- Full-bleed wallpaper, two image layers for crossfade, dark scrim.
- Topbar: text brand left; utility icons and centred clock stack right.
- Stage: eyebrow, large title, subtitle. It updates as focus moves.
- Dock: five items only. No labels.
- The dock is the only persistent app-navigation surface; topbar icons are utilities.

### Idle

After **60 seconds** without input the home enters idle. The greeting eyebrow,
a glass clock, and a short prompt crossfade in. The dock recedes; focused-item
rings are suppressed. Any remote event wakes it.

The glass clock uses a translucent card with a soft blur and a light edge,
inspired by couch-tv's scene clocks. It shows the local time and date and
updates with the topbar clock. Every four minutes it shifts a few pixels
within the title block and returns to its origin on wake, so a static clock
face does not sit on one set of OLED pixels.

Idle is not a screensaver and does not hide the photo. It removes the
"app selected" copy and makes the home feel ambient.

### All Apps

A full-screen panel over the wallpaper. It hides the home topbar, stage and
dock. It has its own brand-and-clock topbar, a title block, and a 5x3 grid.

The grid order is fixed:

| Row | Items |
| :--- | :--- |
| 1 | Netflix, YouTube, Prime Video, Disney+, Stremio |
| 2 | Spotify, Moonlight, AirPlay, Media, Browser |
| 3 | Inputs, TV Guide, Ambilight, Settings, System |

`All Apps` itself is only a dock item; it is not repeated in the grid. The
grid holds 15 items. If more are added, page the grid; do not introduce a
scrollbar on the home surface.

### Search

A full-screen search panel. It has no brand or clock: the input is the focus.
The search field is 1240px wide and 76px tall. Results use two columns with
11px uppercase group titles. Pressing Down from the input moves into results;
Back closes the panel. A blank query shows all apps and destinations. A
non-empty query adds one `Search the web` row.

Search is the only surface that needs text entry. Use the native TV OSK; do not
build a second on-screen keyboard into this page. See the current keyboard
status in [STATE.md](STATE.md).

### Ambilight

A contextual bottom sheet, not a settings page. It is **312px** tall, uses
dark glass, and holds one row of four modes plus one footer row.

- Modes: Off, Follow video, Lounge, Music.
- The active mode has a check.
- Left/Right moves between modes; Enter sets the active mode and updates the
  check in place.
- The only footer action is **Open Ambilight settings**, which hands off to
  the native settings surface.
- There is intentionally **no brightness control** here. Brightness belongs to
  the TV/native Ambilight settings and must not be duplicated as a local slider.
- The sheet hides the title block and the dock while open. The topbar remains.
- Closed means fully hidden: no shadow, no visible edge, no dock overlap.

## Visual system

### Canvas and spacing

| Token | Value | Use |
| :--- | :--- | :--- |
| Viewport | 1920x1080 | Fixed panel output; no page scroll. |
| Page padding | 84px | Left/right safe area. |
| Top padding | 64px | Brand and topbar safe area. |
| Bottom padding | 56px | Dock and back-hint safe area. |
| Topbar height | 132px | Home and full-screen panels. |
| Panel header top | 190px | All Apps and future full-screen panels. |
| Panel content top | 370px | Grid/list start in a full-screen panel. |
| Back hint bottom | 54px | Full-screen panels. |

### Colour

The palette is neutral. Colour comes from the wallpaper and app artwork.

| Token | Value | Use |
| :--- | :--- | :--- |
| `--black` | `#000000` | Base. |
| `--ink` | `#050506` | Page base. |
| `--white` | `#ffffff` | Focus, active, primary emphasis. |
| `--t1` | `rgba(255,255,255,.96)` | Primary text. |
| `--t2` | `rgba(255,255,255,.56)` | Secondary text and values. |
| `--t3` | `rgba(255,255,255,.34)` | Eyebrows, hints, metadata. |
| `--line` | `rgba(255,255,255,.12)` | Dividers and edges. |
| `--line-soft` | `rgba(255,255,255,.07)` | Quiet dividers. |
| `--glass` | white 10% to 5.5% vertical gradient | Dock and glass surfaces. |
| `--glass-border` | `rgba(255,255,255,.15)` | Glass edge. |

Do not add a brand accent colour. Red is reserved for destructive confirmation
actions, not normal navigation.

### Type

The reference uses the TV's installed **NeueFrutigerWorld Book**. The static
prototype falls back to Segoe UI/Roboto if the font is unavailable.

| Role | Size / weight | Notes |
| :--- | :--- | :--- |
| Brand | 24px / 500 | `FreeTitan`, tight tracking. |
| Byline | 11px / 500 | `local dashboard`, 50% white. |
| Time | 28px / 500 | Tabular numbers. |
| Date | 12px / 500 | 62% white, sentence case, centered under time. |
| Eyebrow | 11px / 600 | Uppercase, 0.24em tracking, `--t3`. |
| Home title | 96px / 500 | Line height .94, -0.035em tracking. |
| Idle clock | 128px / 300 | Glass card, only in idle. |
| Subtitle | 21px / 400 | 56% white, 1.3 line height. |
| Panel title | 56px / 500 | All Apps and library panels. |
| Sheet title | 36px / 500 | Context sheets. |
| Tile label | 15px / 500 | Under app icons. |
| Settings row | 18px / 500 | Values 15px / 400, `--t2`. |

Keep body copy at 14px or larger. Hints are the only 10-11px text, and they are
never the only way to understand an action.

### Glass

Use a single dark glass treatment. Do not stack glass cards inside glass
panels.

| Surface | Background | Backdrop |
| :--- | :--- | :--- |
| Dock | white 7.5% to 3.5% gradient | blur(36px) saturate(130%) |
| Full-screen panel | black 56% | blur(36px) saturate(120%) |
| Search panel | black 60% | blur(40px) saturate(120%) |
| Bottom sheet | `rgba(18,18,20,.82)` | blur(50px) saturate(130%) |

Borders are 1px at 9-16% white. Shadows are broad and black; avoid hard drop
shadows. Test blur cost on the actual TV; if it drops frames, reduce blur
radius before changing the composition.

### Focus

Focus is the primary interaction signal.

- Ring: 2px solid white at 92%, plus an 8-10px white halo at 8-10%.
- Lift: `scale(1.06) translateY(-3px)` on dock icons;
  `scale(1.05)` on app tiles; `scale(1.02)` on presets.
- Never use colour alone. A focused row also gets a background tint.
- In idle, do not draw a focus ring. The screen is ambient, not interactive.
- Focusable items must be at least 48px in the smallest dimension; primary
  dock targets are 76px.

### Motion

| Motion | Duration / curve |
| :--- | :--- |
| Focus lift | 0.22s spring (`cubic-bezier(.18,.9,.32,1.12)`) |
| Dock recede | 0.5s spring |
| Copy swap | 0.45-0.55s ease |
| Panel open/close | 0.26-0.35s ease |
| Wallpaper crossfade | 1.1s ease |
| Idle | 60s of no input |

Respect `prefers-reduced-motion`: all transitions collapse to 0.01ms. The
prototype also supports `?snap=1` to disable transitions for still capture.

## Components

### Topbar

- Height 132px, 84px side padding.
- Brand left: `FreeTitan` over `local dashboard`. No mark, no logo tile, no
  `FT` monogram.
- Right: optional utility icon buttons, then the clock stack.
- Home utility icons: wallpaper cycle, search, settings.
- Full-screen panels use brand + clock only; they do not repeat the utility
  icons.
- Icon buttons are 48px circles with 22px icons.
- Clock is centered as a stack: time above date.

### Wallpaper

- Full-bleed, `object-fit: cover`, centre position.
- Two image layers; only one is visible.
- New photo: crossfade over 1.1s.
- Rotation: **120 seconds**.
- Selection: shuffled bag across the local set; no immediate repeat.
- Manual **cycle** advances immediately and restarts the timer.
- The timer pauses while the document is hidden.
- Start index is random unless `?wallpaper=N` is supplied.
- The photo is darkened by the scrim, not by a heavy global tint.

Scrim:

```css
linear-gradient(180deg,
  rgba(0,0,0,.42) 0%,
  rgba(0,0,0,.06) 26%,
  rgba(0,0,0,.34) 68%,
  rgba(0,0,0,.92) 100%),
linear-gradient(90deg,
  rgba(0,0,0,.58) 0%,
  rgba(0,0,0,.16) 34%,
  rgba(0,0,0,0) 64%)
```

This keeps the title legible on the left and the dock legible at the bottom
without flattening the whole image.

### Stage

- Eyebrow tells the item kind: `APP`, `ACTION`, `DESTINATION`, or `ALL`.
- Title is the item name; the subtitle is one short line.
- Focus updates the stage immediately; there is no separate details page for
  apps that already have a direct action.
- The stage is decorative copy, not a second navigation layer.

### Dock

Five items, in this order:

1. Stremio
2. YouTube
3. Spotify
4. Inputs
5. All Apps

The dock has no labels. Each icon is a button with an `aria-label`.

| State | Scale | Opacity | Trigger |
| :--- | :--- | :--- | :--- |
| Focus inside dock | 1.00 | 1.00 | A dock item has focus. |
| Focus outside dock | 0.90 | 0.55 | Focus is in the topbar or another home region. |
| Idle | 0.93 | 0.72 | 60s without input. |
| Sheet open | hidden | 0 | Ambilight sheet is open. |
| Full-screen panel | hidden | 0 | All Apps or Search is open. |

Dock geometry: 76px icons, 17px radius, 84px item width, 10px gap, 12px/16px
padding, 30px outer radius, 56px bottom offset. Focused icon: 1.06 scale, 3px
lift, white border, 2px ring plus 8px halo.

The dock must never sit under a toast or a transient message. There is no such
layer.

### App tiles

- 138px icon, 31px radius, 15px label below.
- Five columns, 34px row gap, 24px column gap.
- Focus: 1.05 scale, white ring, label to white.
- Labels are always visible in All Apps; the dock is the only label-free
  surface.

### Presets

- Four equal columns, 96px tall, 24px radius.
- Icon 30px, label 17px, check 20px on the right.
- Active: 12% white fill, 46% border, check visible.
- Focus: 1.02 scale, white ring plus halo.
- A preset changes state immediately; no Save button and no toast.

### Back hints

- Full-screen panel: bottom-left `BACK Home`, 11px uppercase, key cap style.
- Search and sheet: top-right `BACK to close`, same treatment.
- The hint is a reminder, not a button. Back/Escape is the actual control.

## Panels

### Archetypes

| Archetype | Use | Examples | Never use for |
| :--- | :--- | :--- | :--- |
| Home stage | The default surface. | Cinema home, idle. | Settings trees, long lists. |
| Full-screen panel | Browsing or managing a collection. | All Apps, Search, Settings, Inputs, System. | A single binary choice. |
| Context sheet | One small, contextual choice. | Ambilight modes. | Multi-level settings, scrolling lists. |
| Confirmation dialog | Destructive or irreversible actions. | Reset, forget network, remove app. | Success messages. |
| Native handoff | The TV owns the screen/engine. | Picture, Sound, native Sources, TV Guide. | Duplicating controls locally. |
| Notification | **Not used.** | None. | Any status or confirmation. |

### Full-screen panel contract

A full-screen panel is the default container for anything larger than a context
sheet.

```html
<section class="panel" aria-label="Settings" inert>
  <header class="topbar panel-topbar"></header>
  <div class="panel-head">
    <div class="eyebrow">SYSTEM</div>
    <h1 class="panel-title">Settings</h1>
    <p class="panel-sub">Picture, sound, network and system.</p>
  </div>
  <div class="panel-body"><!-- grid or list --></div>
  <div class="panel-back"><span class="key">BACK</span> Home</div>
</section>
```

Rules:

1. `position: absolute; inset: 0; z-index: 100`.
2. Background: black 56% over the wallpaper plus 36px blur; same glass language
   as All Apps.
3. Topbar: brand + clock only. Do not repeat the home utility icons.
4. Header: eyebrow at 190px, title 56px/500, subtitle 17px/`--t2`.
5. Content starts at 370px and uses the 84px page padding.
6. Back hint at 54px from the bottom.
7. Hide the home with `inert` and `.is-overlay`; remove the panel's `inert`.
8. Focus the first item (or the selected category/item), trap focus inside the
   panel, and restore the previous focus on close.
9. Back/Escape closes the panel. Reset the idle timer after open and close.
10. No toast, no dock, no scrollbar. If content exceeds the panel, page it or
    split it into subpages.

The prototype currently uses `.allapps` as the full-screen shell and
`.search-overlay` for search. Generalise that shell to `.panel` when the
production dashboard is built; do not copy the All Apps styling into new
selectors.

### Context sheet contract

Use a sheet only when all of these are true:

- One question with at most four choices.
- No nested navigation.
- No scrolling.
- The wallpaper context should remain visible.

Geometry: full width, 312px tall, 36px top corners, dark glass, 34px top
padding. The sheet title is 36px; the subtitle is 14px. Four choices in a row,
then one footer row. Back hint top-right.

While open:

- Add `.is-sheet` to the home; hide `.titleblock` and `.dock`.
- Keep the topbar visible.
- Put the sheet above the home (`z-index: 120`) and mark it `inert` when closed.
- Focus the active choice.
- Back closes and restores focus.

Do not put a settings form, a list of values, or a brightness slider in a
sheet. The Ambilight sheet is the canonical example; it is a mode picker, not a
settings page.

### Confirmation dialog

Use only for destructive or hard-to-reverse actions.

- Centered card, 560-640px wide, dark glass, 24-28px radius.
- Title 28px/500; one short explanatory line at 16px/`--t2`.
- Two actions: Cancel (default focus) and the destructive action.
- Destructive action uses a red text/fill, not the normal white focus ring
  alone.
- Trap focus; Back cancels.
- No toast after confirmation; the row or list updates inline.

### Native handoff

The TV owns picture, sound, tuner, inputs, Ambilight hardware, and much of
network/system. The local UI must not pretend to own them.

- A native-owned row shows a chevron and a real current value if available.
- If no value bridge exists, label the row **Open TV settings**.
- Pressing it launches the native surface through the action bridge.
- No success toast. The native screen is the feedback.
- If a destination is unavailable, show an inline disabled reason on the row
  (for example, `Not installed`). Do not use a toast.

Current native Settings and the local keyboard are unresolved; check
[STATE.md](STATE.md) before building local settings or text entry.

### Notifications

There is no notification or toast system.

The earlier prototype showed a bottom toast over the dock. It was removed
because:

- it covered the dock at the exact moment the user was navigating it;
- a TV action should either navigate, change state, or do nothing;
- there is no useful ambient notification stream on this dashboard.

Use instead:

| Situation | Feedback |
| :--- | :--- |
| App launch | Navigate; the app is the feedback. |
| Ambilight mode | Active check and highlight change immediately. |
| Wallpaper cycle | The wallpaper changes immediately. |
| Setting value | The value updates inline. |
| Unavailable destination | Inline row text and disabled state. |
| Destructive action | Confirmation dialog, then inline state. |

If a future feature truly needs a transient message, put it inside the active
panel's header area, never over the dock. The default answer is no message.

## Settings blueprint

Settings is a **full-screen panel**, not a sheet, with a two-pane layout.

```text
┌──────────────────────────────────────────────────────────────┐
│ FreeTitan                                          18:07     │
│ local dashboard                                Sat 31 Oct    │
│                                                              │
│ SYSTEM                                                       │
│ Settings                                                     │
│ Picture, sound, network and system.                          │
│                                                              │
│ FreeTitan     │  General                                     │
│ Picture       │  Wallpaper rotation          2 minutes  ›    │
│ Sound         │  Clock                       24-hour   [on]  │
│ Ambilight     │  About                                      │
│ Network       │  Version 0.1.9                              │
│ System        │                                             │
│ About         │                                             │
│                                                              │
│ BACK Home                                                    │
└──────────────────────────────────────────────────────────────┘
```

### Structure

- Topbar: brand + clock, no utility icons.
- Header: `SYSTEM` eyebrow, `Settings` title, one-line subtitle.
- Left rail: categories, 340-360px wide. Row height 64px. Selected category has
  a 8-10% white fill and white label; focus uses the standard white ring.
- Right pane: category title at 24px/500, then rows. Row height 72px, 18px
  label, 15px value at `--t2`, 20px chevron. Dividers are 1px `--line-soft`.
- Back hint bottom-left.
- No scrolling. One category per screen. If a category needs more than ~6
  rows, split it into subpages.

### Focus and navigation

1. Open Settings from the topbar gear or the All Apps tile.
2. Focus the selected category in the left rail.
3. Up/Down moves categories; Right/Enter enters the right pane.
4. In the right pane, Up/Down moves rows; Left returns to the category rail.
5. Enter on a local row toggles/opens it; Enter on a native row launches native.
6. Back from the right pane returns to the rail; Back from the rail closes the
   panel and restores the previous focus.

### Local versus native

Split settings by ownership:

| Category | Owner | Pattern |
| :--- | :--- | :--- |
| FreeTitan | Local | Real local preferences; toggle/slider inline. |
| Picture | Native | Current value + chevron; launch native. |
| Sound | Native | Current value + chevron; launch native. |
| Ambilight | Native | Open native Ambilight settings; no local brightness. |
| Network | Native | Current value + chevron; launch native. |
| System | Native/read-only | Version, storage, uptime; no destructive local controls. |
| About | Local | Read-only app/repo/version details. |

Only build local controls for values the dashboard actually owns. A local
"Wallpaper rotation" row is valid because the dashboard owns the timer. A local
"Ambilight brightness" row is not valid unless it reads and writes the real
hardware value; the approved design removes it.

### Row controls

- **Toggle**: 52x30px track, 24px knob. On = white; off = 18% white. The whole
  row is focusable, not just the switch.
- **Slider**: 8px track, 20px thumb, white fill, 10% keyboard steps. Only when
  a real value exists. The value is shown at the right in 15px/`--t2`.
- **Choice**: label left, current value right, chevron; Enter opens a small
  context list or native surface.
- **Action**: label left, chevron; no fake status. If the action cannot run,
  show an inline reason and disable it.

No Save button. Local changes apply immediately. Native rows leave the local
UI and let the native screen own the interaction.

### Empty, disabled, and loading

- Empty: one 18px `--t3` line; no spinner if the result is local and synchronous.
- Disabled: 34% white, no focus ring, inline reason; do not use a toast.
- Loading: only for a real bridge call; show a quiet inline label, not a modal.
- Error: inline row text; do not overlay the dock.

## Future panels

### Inputs

**Implemented in the Cinema reference (server-backed).** Full-screen source
picker. Grid of source cards (TV, HDMI 1-4) or a native handoff. Mark the
current source. Enter switches source. No toast. The source list comes from the
PHI bridge; the server's native `Sources` key is the fallback.

### TV Guide

Native-owned. Use a full-screen local shell with a clear native handoff, or
open the native guide directly. Do not recreate programme data locally.

### App detail

If an app needs a detail screen, use a full-screen panel: large artwork or
shelf on the right, title/metadata on the left, one primary **Open** action.
Back returns to All Apps. Do not use a sheet.

### System / About

**Implemented as the System panel (server-backed).** Read-only full-screen
panel. Version, power, source, processor, memory, temperature, uptime,
storage, network, Wi-Fi, server and Home Assistant state, plus the admin
address. No destructive local controls.

### Media / USB

Use the full-screen library pattern with a paginated grid. No horizontal
scrolling on the home surface. Empty state is a single centred line.

### Search and keyboard

Search is already a full-screen panel. Text entry depends on the native OSK;
see [STATE.md](STATE.md). Do not add a second web keyboard unless the native
path is proven unusable.

## Prototype and website

The approved reference lives in `design/variants/`:

| File | Purpose |
| :--- | :--- |
| `cinema.html` | Chosen Cinema home. |
| `common.css` | Shared tokens, topbar, stage, dock, panels, sheet. |
| `common.js` | Data, focus engine, overlays, wallpaper, clock, idle. |
| `variant-cinema.css` | Cinema title position only. |
| `wallpapers.js` + `wallpapers/` | 50 local 1920x1080 reference photos. |
| `screenshots/` | Review stills for this document. |
| `gallery.html`, `split.html` | Early explorations; not the direction. |

### Run it

From the repository root:

```bash
python3 -m http.server 8000
# open http://localhost:8000/design/variants/cinema.html
```

The prototype expects the stock font and icons under
`assets/firmware/apext0/...`, which is gitignored. It is a review artifact, not
a deployable dashboard. Production must use the installed TV font/icons and the
existing native bridge, not these paths.

### Review parameters

| Parameter | Effect |
| :--- | :--- |
| `?wallpaper=N` | Pin a 0-based wallpaper index. |
| `?wpms=5000` | Override rotation interval for preview; minimum 500ms. |
| `?snap=1` | Disable transitions for still capture. |
| `?state=all` | Open All Apps. |
| `?state=search` | Open Search. |
| `?state=idle` | Show the idle home. |
| `?state=ambilight` | Open the Ambilight sheet. |
| `?q=stremio` | Prefill the search query when `state=search`. |

### Checks

```bash
node --check design/variants/common.js
python3 -m unittest discover tests
```

Screenshots were captured at 1920x1080 with Chromium 124. Keep new review
stills in `design/variants/screenshots/` and reference them here.

## New panel checklist

1. Choose the archetype: full-screen panel, context sheet, dialog, or native
   handoff. Do not default to a new overlay style.
2. Reuse the tokens in this document. Add no new colour, font, radius, or
   shadow language.
3. Full-screen panels get brand + clock, header, content, and back hint.
   Context sheets get title + subtitle + back hint only.
4. Hide the dock and title block when the panel owns the screen. Never draw a
   panel over the dock.
5. Mark the home `inert`, focus the first/selected item, trap focus, restore the
   previous focus on close, and reset the idle timer.
6. Support D-pad, Enter/Space, Back/Escape. Do not require a pointer.
7. Provide focus, selected, disabled, empty, and error states. Disabled items
   are not focusable.
8. Use inline feedback. Do not add a toast.
9. Keep content inside 1920x1080 without scrolling. Page or split if needed.
10. Verify the native bridge before exposing a TV-owned value. If there is no
    bridge, make the row a native handoff or omit it.
11. Add a review screenshot and update this document if the pattern is new.
12. Run `node --check` and the Python tests.

## Dependencies and open items

- **Native Settings** and **local keyboard** are unresolved; see
  [STATE.md](STATE.md). This affects Settings and Search handoff.
- **Backdrop blur** performance on the TV is not measured in this design.
  Reduce blur before compromising layout.
- **Paged collections** (more than 15 apps, long settings) are specified but
  not implemented.
- The custom rootfs serves the Cinema build from `design/variants`.

## Non-goals

- No cloud recommendations, ads, account prompts, or telemetry.
- No top navigation bar, logo mark, or dock labels.
- No toast/notification layer.
- No local brightness slider in Ambilight.
- No fake toggles, sliders, or values.
- No early-sketch visual language (pills, accent glows, poster rows)
  from the older sketch.
- No Gallery/Split variants in production; Cinema is canonical.
