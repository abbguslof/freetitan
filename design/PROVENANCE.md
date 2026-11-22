# Design provenance

The files in `variants/` (HTML, CSS, JavaScript) are part of FreeTitan and are
licensed under the repository's MIT license.

## Wallpapers

The 50 JPEG images in `variants/wallpapers/` are generated colour-field
compositions made for FreeTitan. They are deterministic fixtures, contain no
EXIF metadata, and are licensed under MIT with the rest of the design.

The glass clock in the Cinema idle screen is a FreeTitan implementation. Its
direction comes from [couch-tv](https://github.com/Seagey/couch-tv) (MIT); see
[CREDITS.md](../CREDITS.md).

To regenerate the set, use a Pillow script with the palette and seed shown in
the repository history. Any replacement set must keep the `01.jpg` to
`50.jpg` names listed in `variants/wallpapers.js`.

## Screenshots

`variants/screenshots/` contains stills captured from the local variants at
1920x1080. They show the current design and contain no device data, personal
names, or network identifiers.

## Removed material

The early source-photo folder `design/homepagepics/` was removed before public
release. It is not part of the product and is not referenced by the build.
