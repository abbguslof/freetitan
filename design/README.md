# Design assets

| File | Use |
| :--- | :--- |
| `home.png` | The first Home screen: focused app banner with rotating featured info and the translucent pinned dock of six apps at the bottom. The full app library sits below on scroll. |
| `setup.png` | The **Pick your dock** step in the first-run wizard: a live six-slot dock preview, banner icons, dock order numbers, and the catalog app list. |
| `remote.png` | The phone remote in a 390 by 844 viewport. |
| `settings.png` | The TV Settings dialog with colour, clock, background, Default Home actions, access, privacy, Home screen, Apple Home, and Home Assistant status. |
| `wallpapers/05.jpg` | The built-in dusk wallpaper. |
| `PROVENANCE.md` | Where these assets come from. |
| `../ui/tv/public/icons/banner/` | Rectangular typographic banner icons for the seed catalog. |

The repository banner, logo, and social preview live in `../assets/`:
`banner.svg`, `freetitan.svg`, and `social-preview.png`.

The home is the Vite app in `ui/tv`. The image build stages it at `/` with the
wallpaper set, the placeholder banner icons from `ui/tv/public/icons/banner/`,
and the four stock app logos it reads from the TV firmware under `/icons/`.
The admin page and Home hook assets ship from `daemon/assets`.

## Capturing screenshots

The three web apps render mock data with `?mock`:

```text
http://127.0.0.1:8765/?mock
http://127.0.0.1:8765/?mock&overlay=settings
http://127.0.0.1:8765/?mock&overlay=search
http://127.0.0.1:8765/?mock&overlay=apps
http://127.0.0.1:8765/setup/?mock&step=5
http://127.0.0.1:8765/remote/?mock
```

Build the apps with `sh tools/build_ui.sh`, serve `ui/tv/dist` at `/` with
`ui/remote/dist` at `/remote/` and `ui/setup/dist` at `/setup/`, and mount
`daemon/assets/fonts` at `/fonts` and `design/wallpapers` at `/wallpapers`.
Capture Home and Settings at 1920 by 1080, setup at 1440 by 1000, and the
remote at 390 by 844. Mock mode loads the placeholder banner icons from
`/icons/banner/`. A TV build can also stage the four stock firmware logos under
`/icons/` for catalog entries that point at them.
