# Community

FreeTitan is an experimental work in progress, so reports about what works and
what breaks are useful. Owners share setups, themes, model reports, and fixes
through [GitHub Discussions](https://github.com/abbguslof/freetitan/discussions),
[issues](https://github.com/abbguslof/freetitan/issues/new/choose), and pull
requests. The project is small and volunteer-run; clear reports and good
reproduction steps help more than volume. Start with the
[welcome discussion](https://github.com/abbguslof/freetitan/discussions/1).

## Where to post

| Topic | Place |
| :--- | :--- |
| A question about setup or daily use | [Discussions](https://github.com/abbguslof/freetitan/discussions), Q&A |
| A screenshot, theme, profile, or catalog entry | [Discussions](https://github.com/abbguslof/freetitan/discussions), Show and tell |
| A bug in the home, remote, wizard, server, or docs | [Bug report](https://github.com/abbguslof/freetitan/issues/new/choose) |
| A result on another model or firmware | [Hardware report](https://github.com/abbguslof/freetitan/issues/new/choose) |
| An idea for customisation, custom apps, banner art, or the community flow | [Feature request](https://github.com/abbguslof/freetitan/issues/new/choose) or Discussions, Ideas |
| Root, persistence, recovery, or firmware research | [Philips Titan OS Toolkit](https://github.com/abbguslof/philips-titanos-tools/issues/new/choose) |
| A fix or new feature | [Pull request](https://github.com/abbguslof/freetitan/contributing) |
| A security issue | [Private vulnerability report](https://github.com/abbguslof/freetitan/security/advisories/new) |

Discussions has categories for Announcements, General, Ideas, Polls, Q&A, and
Show and tell. Q&A uses the question template, Show and tell uses the sharing
template, and Ideas uses the idea template. Issues use YAML forms for bugs,
hardware reports, and feature requests, with a chooser link to the toolkit for
root and recovery reports.

## Share a setup

Read [Share your setup](guides/share.md) before you post a profile. A
shareable profile is a small JSON patch for `/api/settings` with UI
preferences only. It never includes `server.json`, the access code, pairing
creds, MQTT passwords, HomeKit codes, or device identifiers.

Screenshots, CSS, catalog entries, and wallpaper packs are welcome. State the
licence for artwork you did not create. Do not post vendor firmware, extracted
vendor filesystems, raw device dumps, or publisher logos you do not have
permission to redistribute.

## Before posting

- Name the TV model, chassis, firmware, and FreeTitan version. Exact strings
  matter.
- Say which install path you used (USB or network) and whether the recovery
  path works.
- Remove serials, MACs, SSIDs, private and public IP addresses, access codes,
  pairing credentials, HomeKit codes, and session cookies.
- Keep logs to the relevant lines.
- Use read-only probes on a TV you do not own or cannot recover.

## Support boundary

The verified unit is `55PUS8000/12` with the replacement board on
`TPN256E_V056.002.236.191`. Other models are external reports. A report on one
build does not prove another build. The project can help you read the
evidence and fix a reproducible bug, and cannot promise a working install on
an untested model.

The toolkit owns root, persistence, recovery, and firmware research. Send
those reports to [philips-titanos-tools](https://github.com/abbguslof/philips-titanos-tools)
so the two repos keep clear ownership.

## Code of conduct

Be direct and technical. Disagreement about a design or a test is welcome.
Personal attacks, use on devices you do not own, and posting other people's
device data are not. See [CODE_OF_CONDUCT.md](https://github.com/abbguslof/freetitan/blob/main/CODE_OF_CONDUCT.md).
