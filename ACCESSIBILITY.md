# Accessibility

This repository ships user-facing pages on the TV, a phone remote, a first-run
wizard, a server admin page, and the Markdown docs. Nobody has audited the
pages against WCAG 2.2. This page records what works, what is known to be
incomplete, and how to report a problem.

## Docs site and repository docs

- Pages use headings, link text, tables, and code blocks. The MkDocs Material
  site builds with search and a light and dark palette.
- Product screenshots and the repository banner have alt text on the pages
  that use them.
- Code blocks use plain text and copy buttons in the docs site.
- The docs assume a browser or a Markdown reader. The CLI tools print plain
  terminal text and have no screen-reader mode.

## TV Home

The home at `/` is built from native buttons and supports the TV remote and a
keyboard.

### What works

- The home declares `lang="en"` in `ui/tv/index.html`.
- Tiles, dock items, chips, swatches, and overlay controls are native
  `<button>` or `<a>` elements.
- The UI draws a visible white focus state for remote navigation and
  `:focus-visible`. Focused tiles scale up and keep their labels visible.
- Dock cards are icon-only buttons with an `aria-label` that names the app and
  its type. Search, Inputs, and More are text buttons in the library header.
- Arrow keys move focus, Enter activates the focused tile, and Back or Escape
  closes an overlay.
- Swatches have an `aria-label` with the colour value and a title.
- The settings overlay declares `role="dialog"`, `aria-modal="true"`, and an
  accessible name from its title.
- The toast uses `role="status"` and `aria-live="polite"`.
- `ui/tv/src/style.css` honours `prefers-reduced-motion` by stopping the
  background drift, idle drift, and transitions.
- The idle clock drifts and can run without user input.

### Known gaps

- The settings dialog does not trap focus; focus follows the remote grid
  inside the sheet and closes with Back or Escape.
- Contrast of the muted text and the glass shelf varies with the uploaded
  background picture. Nobody has measured it across pictures.
- A screen reader on the TV browser has not been tested.

## First-run wizard

The wizard at `/setup/` renders one step at a time.

### What works

- Native buttons, text inputs, checkboxes, and a form for the access code.
- Arrow keys move a visible white focus ring, Enter or OK activates the focused
  control, and Back or Escape returns to the previous step.
- Colour swatches carry `aria-label="Use #rrggbb"` and a text preview.
- The progress marks have a group label that reads the current step number.
- Choice rows use text labels and a visible selected state, set `aria-pressed`
  on app rows, and give the access code input an `aria-label`.
- The smart home step uses labelled text and password inputs for the optional
  MQTT broker, with clear help text for each field.
- The dock step shows placeholder banner icons next to text labels and a live
  six-slot dock preview. The preview is `aria-hidden`; a visible text count
  reports how many apps are pinned and how many stay in All apps. App rows set
  `aria-pressed`, order badges are decorative, and a text notice explains when
  the six-app dock is full.
- The wizard honours `prefers-reduced-motion` by stopping the step transition.

### Known gaps

- Error text is not tied to the field with `aria-describedby` or a live region.
- Contrast and zoom at 200% have not been checked.

## Phone remote

The phone remote at `/remote/` is a PWA for iPhone, Android, and desktop.

### What works

- The page declares `lang="en"` and a viewport meta tag.
- The D-pad buttons have `aria-label` values for the four directions and OK.
- The access code, keyboard text, weather, background, connection, MQTT, and
  checkbox inputs have `aria-label` values.
- Media buttons have accessible names (Rewind, Play or pause, Fast forward,
  Stop, Sources, Info) and the volume buttons read Volume down and Volume up.
- The remote shows an access-code screen with a native password input and
  submit button.
- The background, weather, and connections cards use native form controls and
  `<details>` sections.
- Controls have a visible white `:focus-visible` ring and reduced-motion
  support.

### Known gaps

- The D-pad is a visual grid; its reading order does not follow the physical
  layout for every screen reader.
- Nobody has measured contrast for the muted text.

## Custom UI example

The custom UI example in `examples/custom-ui/` uses a focus ring, keyboard
drawn focus class, native buttons, an `aria-label` on each tile, a live toast
region, and `prefers-reduced-motion`. It has not been audited against WCAG
2.2 or tested with a screen reader. A custom UI you write owns its own
accessibility.

## Admin page

The embedded page at `/admin/` is derived from Cactarium and Glasshouse.

### What works

- It declares `lang="en"` and starts with a skip link to the main panels.
- Tabs use `role="tablist"`, `role="tab"`, and `role="tabpanel"` with
  `aria-controls` and `aria-labelledby`.
- Many icon buttons carry `aria-label`, switches expose `aria-checked`, and
  toggles expose `aria-pressed`.
- The page supports a light, dark, and auto theme.
- The stylesheet honours `prefers-reduced-motion` by disabling transitions.

### Known gaps

- Focus order in the collapsible sections and on the Home wallpaper strip has
  not been tested with a screen reader.
- Several labels use small type at 11 to 13 px.
- The colour pickers and wallpaper previews rely on visual appearance.
- Nobody has measured contrast across the light and dark themes.

## Reporting

Open an issue with the page, browser or TV firmware, assistive technology,
and the steps to reproduce. Remove device identifiers and credentials. If the
problem exposes a security boundary, use [SECURITY.md](SECURITY.md) instead.

When changing a page, test it with the keyboard, at 200% zoom, and with at
least one screen reader. Add an accessible name when you add an icon-only
button. Do not claim WCAG conformance unless you tested it.
