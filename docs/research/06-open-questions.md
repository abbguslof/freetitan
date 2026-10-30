# Open questions

These decide the architecture. Answer them with one change per reboot.

1. **Home selection:** Is the cloud TitanOS home launched by `nbrowser`/`webui`,
   or by `idtv` itself? Does disabling `nbrowser`/`webui` reveal the native
   `idtv` launcher?
2. **UI page seam:** Does `idtv`/`libsocmw` read `/mtd_apdat/ui/page`? Can it
   point at a custom page on `apdat`?
3. **Keyboard:** Does the native OSK work for a custom page? If not, does the
   browser IME work for a local page in `nbrowser`?
4. **Browser home:** Can `nbrowser` be configured to open a local home page
   without faking a network failure? Is `browser_home/config.json` enough, or is
   `liblauncher.so` involved?
5. **`/swdl`:** Does `/swdl/UI/page` load correctly on this firmware? Does the
   overlay survive reboot? How much space does `/swdl` have?
6. **DRM/VPU:** Does a local UI path keep the Widevine L1/VPU pipeline intact?
7. **Input remap:** Where is the safe key interception point for sponsored keys?
8. **Services:** What is the lightest supervisor for local services (shell,
   Python, or a small C daemon)?
9. **Recovery:** Can every experiment be reverted from the USB root shell
   without SAM or a cold boot?
