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

## Migrating from custom:rpi-monitor-card

Change `type` to `custom:board-monitor-card`. These keys carry over unchanged: `entity`, `name`, `card_style`, `temp_scale`, `show_title`, `fs_severity`, `temp_severity`, `memory_severity`. Not supported: `name_prefix`, `os_age`, `os_update_severity`, `show_os_age`, `show_update_age`, `show_daemon_upd`, `show_os_upd_count`, the history popup and the reporter-daemon update flag. Use `show_os`, `show_age`, `show_updates` and `updates_severity` instead.

## License

MIT. Independent implementation; no code was copied from other cards.
