# Provenance

The product screenshots (`home.png`, `setup.png`, `remote.png`, `settings.png`)
come from the FreeTitan web apps in mock mode. They are MIT. The app tiles use
the banner icons in `ui/tv/public/icons/banner/`; the TV build can also stage
the stock app logos from the owner's firmware at build time. The banner
featured titles and metadata are example catalog entries in the mock data, not
live recommendations.

The banner icons in `ui/tv/public/icons/banner/` are original typographic
artwork for FreeTitan: app names set in Outfit on accent-tinted backgrounds.
They are MIT. They are not official app logos. App names and trademarks remain
the property of their owners.

`wallpapers/05.jpg` is a generated dusk landscape for FreeTitan, made with
ImageMagick gradients, blurred light layers, and ridge shapes. It is MIT.

The repository branding (`../assets/banner.svg`, `../assets/freetitan.svg`,
`../assets/social-preview.png`, and `../docs/logo/freetitan.svg`) is original
artwork for FreeTitan. It is MIT. The banner and social preview render wording
in the Outfit and Manrope fonts and show the current Home layout: the focused
app banner, the bottom glass dock with placeholder banner icons, and the app
library peek.

The drifting clock and the scene-led home draw on ideas from
[couch-tv](https://github.com/Seagey/couch-tv) and
[CleanYourTV](https://github.com/gathin23/cleanyourtv), both MIT. No code is
copied. See [CREDITS.md](../CREDITS.md).

The app uses the Outfit and Manrope fonts from `daemon/assets/fonts/` under the
SIL Open Font License. The screenshots show the placeholder banner icons. A
hardware build can show the stock app logos when a catalog entry points at
`/icons/`; those logos are read from the owner's TV firmware at build time, are
not stored in this repository, and remain trademarks of their owners.
