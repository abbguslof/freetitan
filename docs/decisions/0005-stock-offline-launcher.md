# Use the stock offline launcher; do not replace `com.tpv.opera` by directory overlay

The visible browser is `com.tpv.opera/bin/browser.out`. The stock **offline
launcher** is the only local page that is focused and receives remote input. A
narrow bind mount over only `pages/offlinelauncher` is denied by SELinux; a full
`com.tpv.opera` directory overlay with the stock `run_browser.sh` and only the
page changed black-screens; the URL cache files are outputs, not the home
source; and the native RPC at `28001` is not reachable from `nbrowser`/a raw
proxy.

We will use the **stock offline launcher + on-device `0x74` trigger** as the
Track A local home, and curate its writable app-list JSON. The FreeTitan page
requires Track B (modified image or native webview app) and is not part of the
Track A home.

**Status:** proposed

**Consequences:** Track A has a local, ad-free, input-capable home but uses the
stock offline launcher UI and the stock app tiles. The stock store remains the
only known Stremio bookmark path. Track B is required for the FreeTitan page.
