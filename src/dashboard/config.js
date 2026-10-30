window.FREETITAN_CONFIG = {
  "name": "FreeTitan",
  "version": "0.1.0",
  "tiles": [
    {"id": "watch-tv", "label": "Watch TV", "action": "input.tv"},
    {"id": "hdmi1", "label": "HDMI 1", "action": "input.hdmi1"},
    {"id": "hdmi2", "label": "HDMI 2", "action": "input.hdmi2"},
    {"id": "hdmi3", "label": "HDMI 3", "action": "input.hdmi3"},
    {"id": "hdmi4", "label": "HDMI 4", "action": "input.hdmi4"},
    {"id": "apps", "label": "Apps", "action": "ui.apps"},
    {"id": "browser", "label": "Browser", "action": "app.browser"},
    {"id": "stremio", "label": "Stremio", "action": "app.stremio"},
    {"id": "netflix", "label": "Netflix", "action": "app.netflix"},
    {"id": "prime", "label": "Prime Video", "action": "app.prime"},
    {"id": "disney", "label": "Disney+", "action": "app.disney"},
    {"id": "youtube", "label": "YouTube", "action": "app.youtube"},
    {"id": "spotify", "label": "Spotify", "action": "app.spotify"},
    {"id": "sources", "label": "Sources", "action": "ui.sources"},
    {"id": "settings", "label": "Settings", "action": "ui.settings"},
    {"id": "ambilight", "label": "Ambilight", "action": "ui.ambilight"},
    {"id": "system", "label": "System", "action": "ui.system"}
  ],
  "apps": {
    "app.browser": {
      "method": "setup.system.apps.openNetBrowser",
      "params": {"url": "about:blank", "postdata": ""}
    },
    "app.stremio": {
      "method": "setup.system.mqtt.open.app",
      "params": {"appName": "generic", "url": "https://web.stremio.com/", "is_fvp_app": false}
    },
    "app.netflix": {
      "method": "setup.system.mqtt.open.app",
      "params": {"appName": "Netflix", "url": "", "is_fvp_app": false}
    },
    "app.prime": {
      "method": "setup.system.mqtt.open.app",
      "params": {"appName": "Prime_video", "url": "", "is_fvp_app": false}
    },
    "app.disney": {
      "method": "setup.system.mqtt.open.app",
      "params": {"appName": "Disney", "url": "", "is_fvp_app": false}
    },
    "app.youtube": {
      "method": "setup.system.mqtt.open.app",
      "params": {"appName": "Youtube", "url": "", "is_fvp_app": false}
    },
    "app.spotify": {
      "method": "setup.system.mqtt.open.app",
      "params": {"appName": "Spotify", "url": "", "is_fvp_app": false}
    }
  },
  "search": {
    "label": "Search",
    "placeholder": "Type with the TV keyboard"
  }
};
