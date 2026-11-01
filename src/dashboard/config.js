window.FREETITAN_CONFIG = {
  "name": "FreeTitan",
  "version": "0.1.9",
  "tiles": [
    {"id": "search", "label": "Search", "action": "ui.search"},
    {"id": "watch-tv", "label": "Watch TV", "action": "input.tv"},
    {"id": "hdmi1", "label": "HDMI 1", "action": "input.hdmi1"},
    {"id": "hdmi2", "label": "HDMI 2", "action": "input.hdmi2"},
    {"id": "hdmi3", "label": "HDMI 3", "action": "input.hdmi3"},
    {"id": "hdmi4", "label": "HDMI 4", "action": "input.hdmi4"},
    {"id": "epg", "label": "TV Guide", "action": "ui.epg"},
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
    "app.browser": {"local": "GotoOpenInternet", "args": []},
    "app.stremio": {"local": "GotoOpenInternet", "args": []},
    "app.netflix": {"local": "GotoNetflix", "args": ["localfunction:gotonetflix", "favorite_apps"]},
    "app.prime": {"local": "GotoAIV", "args": ["localfunction:gotoaiv"]},
    "app.disney": {"local": "GotoDisney", "args": ["localfunction:gotodisney", "favorite_apps"]},
    "app.youtube": {"local": "GotoYoutube", "args": ["https://www.youtube.com/tv?launch=menu?launch=menu", "favorite_apps"]},
    "app.spotify": {"local": "loadApp", "name": "Spotify"}
  },
  "search": {
    "label": "Search",
    "placeholder": "Type with the TV keyboard"
  }
};
