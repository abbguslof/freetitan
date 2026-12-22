# Design assets

| File | Use |
| :--- | :--- |
| `home.png` | The current Home, used in the README and docs: clock, weather, app logos, and the built-in wallpaper. |
| `setup.png` | The first-run wizard, with the access code, privacy, and Home choices. |
| `remote.png` | The phone remote. |
| `settings.png` | TV Settings: clock, background, access code, privacy, Home, and Apple Home. |
| `wallpapers/05.jpg` | The built-in Home wallpaper. |
| `PROVENANCE.md` | Where these assets come from. |

The repository banner, logo, and social preview live in `../assets/`:
`banner.svg`, `freetitan.svg`, and `social-preview.png`.

The home is the Vite app in `ui/tv`. The image build stages it at `/` with the
wallpaper set and the four stock app logos it reads from the TV firmware. The
admin page and Home hook assets ship from `daemon/assets`.
