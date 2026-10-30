# Open questions

These decide the architecture. Answer them with one change per reboot.

1. **Visible home:** The visible home is `com.tpv.opera/bin/browser.out`
   (Chromium 122), a child of `idtv`, loading `app.titanos.tv`. The local page
   is proven on the panel via `nbrowser`, but input does not follow it. How do
   we make `nbrowser` the focused/foreground app (NAM `CONTROL_PROCESS` /
   `COM_SwitchOnProcess`)? Alternatively, how do we load a local page inside the
   existing `browser.out` surface (offline launcher / debug port)?
2. **Home selection:** Is the cloud TitanOS home launched by `nbrowser`/`webui`,
   or by `idtv` itself? Does disabling `nbrowser`/`webui` reveal the native
   `idtv` launcher?
3. **UI page seam:** `/mtd_apdat/ui/page` and `/swdl/UI/page` are
   **TESTED-NEGATIVE** for the visible home. They replace the native
   `mframework` page, but the visible home is the cloud webview. Which page and
   config does the webview actually load?
4. **Keyboard:** Does the native OSK work for a custom page? If not, does the
   browser IME work for a local page in `nbrowser`?
5. **Browser home:** Can `nbrowser` be configured to open a local home page
   without faking a network failure? Is `browser_home/config.json` enough, or is
   `liblauncher.so` involved?
6. **`/swdl`:** Does `/swdl/UI/page` load correctly on this firmware? Does the
   overlay survive reboot? How much space does `/swdl` have?
7. **DRM/VPU:** Does a local UI path keep the Widevine L1/VPU pipeline intact?
8. **Input remap:** Where is the safe key interception point for sponsored keys?
9. **Services:** What is the lightest supervisor for local services (shell,
   Python, or a small C daemon)?
10. **Recovery:** Can every experiment be reverted from the USB root shell
    without SAM or a cold boot?
