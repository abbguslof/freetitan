# Design assets

| File | Use |
| :--- | :--- |
| `home.png` | The current home, used in the README: clock, weather, app logos, and the built-in wallpaper. |
| `setup.png` | The first-run wizard, with the access code, privacy, and Home choices. |
| `remote.png` | The phone remote. |
| `settings.png` | TV settings: clock, background, access code, privacy, Home, and Apple Home. |
| `wallpapers/05.jpg` | The home wallpaper. |
| `PROVENANCE.md` | Where these assets come from. |

The home is the Vite app in `ui/tv`. The image build stages it at `/` with the
wallpaper set and the four stock app logos it reads from the TV firmware. The
admin page and Home hook assets ship from `daemon/assets`.
