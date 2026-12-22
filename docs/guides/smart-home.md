# Smart home integrations

FreeTitan connects to smart homes locally. Apple Home uses HomeKit. Home
Assistant and other MQTT platforms use the MQTT bridge. Neither needs a
FreeTitan account or a cloud service.

| Platform | Connection | What you get |
| :--- | :--- | :--- |
| Apple Home | HomeKit over the local network, port `51826` | Power, volume, mute, TV, and HDMI inputs. |
| Home Assistant | MQTT broker with automatic discovery | Power, volume, mute, Ambilight, buttons, and telemetry sensors. |
| Other MQTT smart homes | MQTT topics under `<prefix>/<device_id>/` | State JSON, availability, and command topics. |

Matter, Alexa, and Google Home are not built in. You can bridge entities
through Home Assistant when you need those ecosystems.

## Apple Home

The HomeKit bridge is on by default. The eight-digit setup code appears in
three places:

- The **Smart home** step and **Finish** step in the first-run wizard.
- TV Settings under **Apple Home**.
- The phone remote under **AirPlay & Cast**.

In the Apple Home app choose **Add Accessory**, enter the code, and assign the
TV to a room. Power, volume, mute, input switching, and TV control appear as
HomeKit services. The bridge listens on `:51826` and keeps the setup code in
`server.json` at mode `0600`.

If pairing fails, check that the phone and TV are on the same LAN and that
`51826` is reachable. The port is opened by `freetitan-init`. You can disable
the bridge with `"homekit": {"enabled": false}` in `server.json`.

## Home Assistant

FreeTitan publishes Home Assistant MQTT discovery and a retained state topic.
Home Assistant creates the device and entities after the bridge connects to
your broker.

### 1. Prepare the broker

You need an MQTT broker the TV can reach on your LAN. The Mosquitto broker add
on in Home Assistant OS is enough. Note the broker host and port (`1883` by
default) plus a username and password if anonymous access is off. Use a broker
account limited to the FreeTitan topics.

FreeTitan uses plain MQTT 3.1.1 over TCP. It does not use TLS on port `8883`.
The broker password crosses your LAN unencrypted. Keep the broker and TV off
the public internet.

### 2. Enable MQTT on FreeTitan

Enter the broker in any of these places:

- The **Smart home** step in the setup wizard.
- The phone remote under **Home Assistant & MQTT**.
- The **MQTT** tab on the server admin page at `/admin/`.

Fill in the broker host, port, username, password, topic prefix, and discovery
prefix. The defaults are port `1883`, topic prefix `freetitan`, discovery
prefix `homeassistant`, and a 10 second publish interval. Save, and the bridge
starts without a reboot.

TV Settings shows the connection state under **Home Assistant & MQTT**.

### 3. Check Home Assistant

Open **Settings**, **Devices & services**, **MQTT**. The TV appears as a
**TitanOS TV** device named after your TV. It adds these entities:

| Entity | Type | Use |
| :--- | :--- | :--- |
| Power | Switch | Turn the TV on or standby. |
| Volume | Number | Set the volume from `0` to the TV maximum. |
| Mute | Switch | Mute or unmute. |
| Ambilight | Switch | Turn Ambilight on or off. |
| Home, Back, Play/Pause, Source | Buttons | Send the matching remote key. |
| CPU, Memory, Uptime | Sensors | TV load and uptime. |
| Temperature, Wi-Fi signal | Sensors | Added when the TV reports them. |

Discovery uses the `homeassistant` prefix and entities are grouped under
`freetitan_<device_id>`. Change the discovery prefix if your Home Assistant
uses another one.

## Other smart homes over MQTT

Any platform that speaks MQTT can talk to FreeTitan: openHAB, Homey, Node-RED,
ioBroker, Domoticz, or your own script. Disable or ignore Home Assistant
discovery and use the topics directly.

`<prefix>` is the topic prefix (`freetitan` by default) and `<device_id>` is
shown under **MQTT** in `/admin/` or as `device_id` in `/api/state`.

| Topic | Payload | Use |
| :--- | :--- | :--- |
| `<prefix>/<device_id>/availability` | `online` or `offline`, retained | Bridge status and MQTT last will. |
| `<prefix>/<device_id>/state` | JSON, retained | Current TV state. |
| `<prefix>/<device_id>/power/set` | `ON` or `OFF` | Power and standby. |
| `<prefix>/<device_id>/volume/set` | Number | Set volume. Values clamp to the TV maximum. |
| `<prefix>/<device_id>/mute/set` | `ON` or `OFF` | Mute or unmute. |
| `<prefix>/<device_id>/ambilight/set` | `ON` or `OFF` | Ambilight power. |
| `<prefix>/<device_id>/button/Home` | `PRESS` | Send a remote key. Also `Back`, `PlayPause`, and `Source`. |
| `<prefix>/<device_id>/key/set` | Key name | Send another key accepted by the TV, such as `Home`, `Back`, or `CursorUp`. |

The state topic carries these fields:

```json
{
  "reachable": true,
  "power": "ON",
  "screen": "On",
  "volume": 18,
  "muted": "OFF",
  "ambilight": "ON",
  "cpu": 12.4,
  "memory": 43.1,
  "uptime": 86400,
  "temperature": 52,
  "wifi_dbm": -58
}
```

`temperature` and `wifi_dbm` appear when the TV reports them. State and
availability are retained, so a controller sees the last state after it
reconnects. Commands trigger a fresh state publish.

## Keep it local

- Do not forward the MQTT broker or TV ports to the internet.
- Give the broker a separate account for FreeTitan, or restrict it to the
  `<prefix>/<device_id>/#` topics.
- `server.json` stores the MQTT password and HomeKit setup code at mode `0600`.
  Never post it in Discussions or a shared profile.
- Do not rely on a cloud service for automation that should work when the
  internet is down.
