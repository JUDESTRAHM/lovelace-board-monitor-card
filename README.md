# Board Monitor Card

A status card for a single-board computer (Raspberry Pi and similar) in Home Assistant. It shows temperature, CPU load, memory and disk use as colored bars, plus uptime, OS release, pending OS updates, how long ago the board last reported, and any under-voltage or throttling flags. Choose a full card or a one-line glance card per board. No dependencies, one JavaScript file, a visual editor included.

It reads the single "monitor" sensor created by the [RPi Reporter MQTT2HA daemon](https://github.com/ironsheep/RPi-Reporter-MQTT2HA-Daemon) (`sensor.rpi_monitor_<hostname>`), which carries all of the board's values as attributes. It is written as a replacement for `ironsheep/lovelace-rpi-monitor-card`, which reads the same sensor but has had no release since March 2023 and no commit since April 2024. Its open issues include [#66, an editor error when the card is registered twice](https://github.com/ironsheep/lovelace-rpi-monitor-card/issues/66), [#68, OS updates not refreshing](https://github.com/ironsheep/lovelace-rpi-monitor-card/issues/68) and [#64, unit missing](https://github.com/ironsheep/lovelace-rpi-monitor-card/issues/64), with no replies from the maintainer.

![Board Monitor Card](https://raw.githubusercontent.com/JUDESTRAHM/lovelace-board-monitor-card/main/screenshot.png)

_The screenshot is rendered from a mocked `hass` object in a test page (see `test/`), with sample values._

This card was tested against a mocked `hass` object in unit tests (jsdom) and in a headless Chromium page (see `test/`). It has not been tested against a real Home Assistant install with a live daemon yet; the attribute names come from the daemon's documented payload. Please report anything that differs.

This is not the same as the System Monitor integration cards: it needs the MQTT daemon's sensor. If you only use the built-in System Monitor integration, a different card is the better fit.

## Install

HACS: open HACS, search for "Board Monitor Card" under Frontend, download, reload the browser.

Manual: copy `board-monitor-card.js` to `config/www/`, then add a dashboard resource `/local/board-monitor-card.js` of type `JavaScript module`.

## Use

Add the card from the card picker ("Board Monitor Card") or in YAML. The entity must be the daemon's monitor sensor, not one of its other sensors.

```yaml
type: custom:board-monitor-card
entity: sensor.rpi_monitor_pimon1
name: Garage Pi          # optional, defaults to the board's hostname
card_style: full         # full | glance
temp_scale: C            # C | F
```

## Options

| Name | Default | Description |
| --- | --- | --- |
| `entity` | required | The daemon's `sensor.rpi_monitor_<host>` sensor |
| `name` | hostname | Title override |
| `card_style` | `full` | `full` (bars and details) or `glance` (one line) |
| `temp_scale` | `C` | `C` or `F` |
| `show_title` | `true` | Show the title (and board model on the full card) |
| `show_os` | `true` | Show the OS release; turns red once that Debian release no longer gets security updates (wheezy, jessie, stretch, buster) |
| `show_updates` | `true` | Show the pending OS update count |
| `show_age` | `true` | Show time since the last report |
| `stale_minutes` | `15` | Flag the report as stale after this many minutes |
| `temp_severity`, `memory_severity`, `fs_severity`, `updates_severity` | see below | Lists of `{from, to, color}`; first match wins |
| `tap_action` | `more-info` | `more-info`, `navigate`, `url`, `call-service` / `perform-action`, or `none` |

Default severity colors: temperature orange from 60 and red from 80 degrees C (always compared in Celsius); memory orange from 61% and red from 75%; disk orange from 61% and red from 86%; pending updates orange from 25 and red from 100.

```yaml
temp_severity:
  - { from: 0, to: 54.99, color: "#43a047" }
  - { from: 55, to: 69.99, color: orange }
  - { from: 70, to: 200, color: red }
```

## Example dashboard

A small sample view you can paste into the raw configuration editor (replace the placeholder entity ids with your own):

```yaml
title: Servers
path: servers
type: sections
max_columns: 1
sections:
  - type: grid
    cards:
      - type: custom:board-monitor-card
        entity: sensor.rpi_monitor_pimon1
        name: Garage Pi
        card_style: full
        temp_scale: C
      - type: grid
        columns: 2
        square: false
        cards:
          - type: tile
            entity: light.office
          - type: tile
            entity: climate.thermostat
          - type: tile
            entity: cover.garage_door
          - type: tile
            entity: lock.front_door
```

8 more ready-made views (living room, bedroom, kitchen, cameras, security, energy, mobile) are in the Home Dashboard Layout Pack ($9): https://dashpack.judestrahm.workers.dev/

Free dashboard guides with copy-paste YAML: https://dashpack.judestrahm.workers.dev/guides/

## Migrating from custom:rpi-monitor-card

Change `type` to `custom:board-monitor-card`. These keys carry over unchanged: `entity`, `name`, `card_style`, `temp_scale`, `show_title`, `fs_severity`, `temp_severity`, `memory_severity`. Not supported: `name_prefix`, `os_age`, `os_update_severity`, `show_os_age`, `show_update_age`, `show_daemon_upd`, `show_os_upd_count`, the history popup and the reporter-daemon update flag. Use `show_os`, `show_age`, `show_updates` and `updates_severity` instead.

## License

MIT. Independent implementation; no code was copied from other cards.

## More cards by the same author

- [activity-feed-card](https://github.com/JUDESTRAHM/activity-feed-card): Activity feed card for Home Assistant: entity changes, calendar events and notifications in one timeline (maintained replacement for home-feed-card) (in HACS default)
- [lovelace-room-banner-card](https://github.com/JUDESTRAHM/lovelace-room-banner-card): Home Assistant Lovelace card: a linkable room banner with a heading and live entity glances. Dependency-free, with a visual editor (in HACS default)
- [lovelace-glance-weather-card](https://github.com/JUDESTRAHM/lovelace-glance-weather-card): A compact Home Assistant weather card: condition, temperature, high/low and a few details, with a visual editor (in HACS default)
- [lovelace-round-sensor-card](https://github.com/JUDESTRAHM/lovelace-round-sensor-card): Circular gauge card for Home Assistant: one sensor as a ring with color stops. Maintained replacement for circle-sensor-card (in HACS default)
- [lovelace-camera-wall-card](https://github.com/JUDESTRAHM/lovelace-camera-wall-card): Lovelace camera card: one big camera plus thumbnails, jumps to the camera with motion. Visual editor, no dependencies (in HACS default)
- [lovelace-entity-panel-card](https://github.com/JUDESTRAHM/lovelace-entity-panel-card): Shows the controls of an entity's more-info dialog inline as a Home Assistant card (in HACS default)
- [lovelace-zha-device-table-card](https://github.com/JUDESTRAHM/lovelace-zha-device-table-card): Sortable table of ZHA (Zigbee) devices with LQI, RSSI, availability and last seen for Home Assistant dashboards (in HACS default)
- [lovelace-desk-height-card](https://github.com/JUDESTRAHM/lovelace-desk-height-card): Sit/stand desk card for Home Assistant: live height, animated desk drawing, up/down/stop and height presets. Replaces the unmaintained linak-desk-card (in HACS default)
- [lovelace-energy-wheel-card](https://github.com/JUDESTRAHM/lovelace-energy-wheel-card): Home Assistant card: solar, grid, home and battery as a wheel of animated arrows, with power, energy and money views (HACS custom repository; default listing pending)
- [lovelace-light-controls-row](https://github.com/JUDESTRAHM/lovelace-light-controls-row): Home Assistant entities-card row for lights: toggle, brightness, color temperature, color sliders, picker and buttons (HACS custom repository; default listing pending)
- [lovelace-media-shelf-card](https://github.com/JUDESTRAHM/lovelace-media-shelf-card): Home Assistant card: browse playlists or albums of a media player as a cover grid, pick the speaker, tap to play (HACS custom repository; default listing pending)
- [lovelace-light-popup-sheet-card](https://github.com/JUDESTRAHM/lovelace-light-popup-sheet-card): Home Assistant light tile that opens a full-screen sheet with a big brightness slider and action buttons. Replaces the unmaintained light-popup-card (HACS custom repository; default listing pending)
- [Card Gate](https://github.com/JUDESTRAHM/lovelace-card-gate): put any card behind a password or confirm tap.
- [Radio Picker Card](https://github.com/JUDESTRAHM/lovelace-radio-picker-card): radio station picker.

