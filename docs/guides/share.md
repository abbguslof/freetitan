# Share your setup

FreeTitan owners can share a profile, a CSS theme, a catalog entry, or a
screenshot in [GitHub Discussions](https://github.com/abbguslof/freetitan/discussions).
This page defines a small, safe profile file and the rules for posting it.

## What you can share

| Item | Best place | Notes |
| :--- | :--- | :--- |
| Screenshots and setup stories | Discussions, Show and tell | Remove device identifiers and private photos. |
| A profile JSON file | Discussions, Show and tell | Use the format below. It carries UI preferences only. |
| CSS or a UI change | Pull request | Include a screenshot and test the UI build. |
| A catalog entry | Pull request or Discussions | Verify the target app name on your TV first. |
| A wallpaper pack | Discussions or a linked repository | You must own or license every image. State the licence. |
| A bug or hardware result | [Issues](https://github.com/abbguslof/freetitan/issues/new/choose) | Use the bug or hardware report form. |

## A shareable profile

A shareable profile is a small JSON object that `/api/settings` accepts. Keep
only the fields you want to share.

```json
{
  "name": "Living room",
  "profile": {
    "accent": "#4f8dff",
    "time_format": "24h",
    "date_format": "long",
    "audio": "auto",
    "apps": ["netflix", "youtube", "prime", "disney"],
    "background": {
      "mode": "builtin",
      "interval": 300
    }
  },
  "launcher": {
    "block_titanos": true
  }
}
```

Field notes:

- `profile.accent` accepts any `#rrggbb` colour.
- `profile.time_format` is `24h` or `12h`.
- `profile.date_format` is `long`, `short`, `iso`, `eu`, or `us`.
- `profile.apps` holds ids from `/api/catalog`. The first six form the pinned
  dock and the rest lead the app library. Leave the list out to use the full
  catalog in catalog order.
- `profile.background.mode` is `builtin`, `static`, `random`, or `order`.
  Picture ids point at files on the TV that uploaded them, so leave
  `pictures` out of a shared file and describe your wallpaper separately.
- `profile.background.interval` is 15, 30, 60, 180, 300, 1800, or 86400
  seconds.
- `launcher.block_titanos` turns the telemetry, ACR, and ad-host block on or
  off.
- `profile.audio` is a stored preference: `auto`, `tv`, `hdmi`, `optical`, or
  `bluetooth`. The server applies it where the TV exposes an output.

Leave out `hostname`, `integrations`, and weather coordinates unless you want
them public. Integration URLs and coordinates can reveal your home network and
location.

Apply a downloaded profile from a computer on the same network:

```sh
curl -sS -X POST "http://<TV_IP>:8088/api/settings" \
  -H "Content-Type: application/json" \
  -H "X-Cactarium-Token: <ACCESS_CODE>" \
  --data @profile.json
```

The access code is the one from the first-run wizard. The TV's own browser
uses a session cookie; the phone remote stores the code in local storage and
sends the same header. Loopback requests from the TV are trusted.

You can also enter every field by hand in TV Settings, the phone remote, or
`/setup/`. The API rejects unknown app ids and invalid colours, formats, or
intervals, so a bad profile returns an error instead of changing the TV.

## What never to share

Do not post any of these in public:

- `/var/lib/freetitan/server.json` and its copy on your workstation. It holds
  the access token, JointSpace credentials and app secret, MQTT password,
  HomeKit setup code, and device id.
- `.jointspace_credentials.json`, pairing PINs, HomeKit codes, or session
  cookies.
- TV serial numbers, MAC addresses, SSIDs, private IP addresses, or public IP
  addresses.
- Vendor firmware packages, extracted vendor filesystems, or raw device dumps.
- Photos with people, addresses, or private screens unless you have permission.

The profile above is a subset of the settings schema. It never needs a token,
pairing credential, or device identifier. If you post a screenshot of
`/admin/`, hide the Server tab, the device id, and the version footer if it
shows a serial.

## Post it well

A useful show-and-tell post includes:

1. A short description of the look or behaviour.
2. Your TV model, chassis, and firmware.
3. The FreeTitan version from the About section of TV Settings.
4. A screenshot or short clip.
5. The profile JSON, CSS diff, or catalog entry.
6. What you tested and what did not work.

Add the licence for any artwork or code you did not write. Mention the author
and link the source. The repo's own code and docs are MIT licensed; your
contribution can use the same licence unless it includes third-party material.

## Review before you apply

Read a shared profile before you send it to your TV. `POST /api/settings` only
changes the supported UI and server settings, so a profile cannot run a shell
command. A shared catalog entry, CSS file, or bind mount can change what Home
shows or which app it launches. Treat those like any other code from the
internet: read the diff and keep a backup.

The [community guide](../community.md) lists the Discussion categories and
support boundaries. The [configuration reference](../reference/configuration.md)
documents every field.
