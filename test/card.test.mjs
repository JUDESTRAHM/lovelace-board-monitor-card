import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mockHass } from "./fixtures.mjs";

const dom = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true, url: "http://localhost/" });
for (const k of ["window", "document", "HTMLElement", "customElements", "CustomEvent", "Event"]) {
  Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true, writable: true });
}
const { severityColor, readInfo, formatUptime, ageMinutes } = await import("../board-monitor-card.js");
const make = (config, hass = mockHass()) => {
  const el = document.createElement("board-monitor-card");
  document.body.appendChild(el);
  el.setConfig(config);
  el.hass = hass;
  return el;
};
const q = (el, s) => el.shadowRoot.querySelector(s);
const all = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const txt = (el) => el.shadowRoot.textContent;

test("registers elements and customCards entry", () => {
  assert.ok(customElements.get("board-monitor-card"));
  assert.ok(customElements.get("board-monitor-card-editor"));
  assert.ok(window.customCards.some((c) => c.type === "board-monitor-card"));
});
test("rejects bad config", () => {
  const el = document.createElement("board-monitor-card");
  assert.throws(() => el.setConfig(null));
  assert.throws(() => el.setConfig({}));
  assert.throws(() => el.setConfig({ entity: "nodot" }));
  assert.throws(() => el.setConfig({ entity: "sensor.x", card_style: "huge" }));
});
test("full card shows host, model, values", () => {
  const el = make({ entity: "sensor.rpi_monitor_a" });
  const t = txt(el);
  assert.match(t, /pip2iotgw\.home/);
  assert.match(t, /RPi 4 Model B/);
  assert.match(t, /65\.2°C/);
  assert.match(t, /12\.5%/);
  assert.match(t, /70%/);
  assert.match(t, /19%/);
  assert.match(t, /up 2d 4h/);
  assert.match(t, /bullseye/);
  assert.match(t, /3 updates pending/);
  assert.match(t, /reported 2 min ago/);
});
test("fahrenheit conversion", () => {
  assert.match(txt(make({ entity: "sensor.rpi_monitor_a", temp_scale: "F" })), /149\.4°F/);
});
test("reads nested info attribute", () => {
  assert.match(txt(make({ entity: "sensor.rpi_monitor_nested" })), /nested\.home/);
});
test("default severity colors: warn and critical, none when fine", () => {
  const ok = make({ entity: "sensor.rpi_monitor_a" });
  const vals = all(ok, ".val");
  assert.equal(vals[0].getAttribute("style"), "color:orange"); // 65.2C
  assert.equal(vals[3].getAttribute("style"), null); // 19% disk
  const bad = make({ entity: "sensor.rpi_monitor_bad" });
  const bv = all(bad, ".val");
  assert.equal(bv[0].getAttribute("style"), "color:red");
  assert.equal(bv[2].getAttribute("style"), "color:red");
  assert.equal(bv[3].getAttribute("style"), "color:red");
});
test("custom severity overrides defaults", () => {
  const el = make({ entity: "sensor.rpi_monitor_a", temp_severity: [{ from: 0, to: 100, color: "#00ff00" }] });
  assert.equal(all(el, ".val")[0].getAttribute("style"), "color:#00ff00");
});
test("unsafe severity color is ignored", () => {
  const el = make({ entity: "sensor.rpi_monitor_a", temp_severity: [{ from: 0, to: 100, color: "red;background:url(x)" }] });
  assert.equal(all(el, ".val")[0].getAttribute("style"), null);
});
test("end of life OS, stale report, throttle flagged", () => {
  const t = txt(make({ entity: "sensor.rpi_monitor_bad" }));
  assert.match(t, /buster \(no longer supported\)/);
  assert.match(t, /120 updates pending/);
  assert.match(t, /reported \d+ d ago/);
  assert.match(t, /Under-voltage detected/);
  assert.ok(q(make({ entity: "sensor.rpi_monitor_bad" }), ".foot .flag"));
});
test("healthy throttle state is not shown", () => {
  assert.doesNotMatch(txt(make({ entity: "sensor.rpi_monitor_a" })), /throttle/i);
});
test("glance style is compact", () => {
  const el = make({ entity: "sensor.rpi_monitor_a", card_style: "glance" });
  assert.ok(q(el, ".glance"));
  assert.ok(!q(el, ".bar"));
});
test("show_* toggles", () => {
  const t = txt(make({ entity: "sensor.rpi_monitor_a", show_os: false, show_updates: false, show_age: false, show_title: false }));
  assert.doesNotMatch(t, /bullseye|pending|reported|pip2iotgw/);
});
test("missing entity and wrong entity messages", () => {
  assert.match(txt(make({ entity: "sensor.nope" })), /Entity not found/);
  assert.match(txt(make({ entity: "sensor.plain" })), /no reporter attributes/);
});
test("escapes untrusted text", () => {
  const el = make({ entity: "sensor.xss" });
  assert.equal(all(el, "img").length, 0);
  assert.match(txt(el), /<img src=x/);
});
test("tap action: more-info default, none disables, call-service", () => {
  const el = make({ entity: "sensor.rpi_monitor_a" });
  let detail; el.addEventListener("hass-more-info", (e) => (detail = e.detail));
  q(el, ".tap").click();
  assert.equal(detail.entityId, "sensor.rpi_monitor_a");
  assert.ok(!q(make({ entity: "sensor.rpi_monitor_a", tap_action: { action: "none" } }), ".tap"));
  const h = mockHass();
  make({ entity: "sensor.rpi_monitor_a", tap_action: { action: "call-service", service: "button.press", target: { entity_id: "button.x" } } }, h);
  q(document.body.lastChild, ".tap").click();
  assert.deepEqual(h.calls[0].slice(0, 2), ["button", "press"]);
});
test("keyboard activation", () => {
  const el = make({ entity: "sensor.rpi_monitor_a" });
  let n = 0; el.addEventListener("hass-more-info", () => n++);
  q(el, ".tap").dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter" }));
  assert.equal(n, 1);
  assert.equal(q(el, ".tap").getAttribute("role"), "button");
});
test("helpers", () => {
  assert.equal(severityColor(5, [{ from: 0, to: 10, color: "red" }]), "red");
  assert.equal(severityColor(null, [{ from: 0, to: 10, color: "red" }], "x"), "x");
  assert.equal(formatUptime({ up_time_secs: 59 }), "0m");
  assert.equal(formatUptime({ up_time_secs: 3700 }), "1h 1m");
  assert.equal(formatUptime({ up_time: "21:08" }), "21:08");
  assert.equal(ageMinutes({ timestamp: "2020-01-01T00:10:00Z" }, null, Date.parse("2020-01-01T00:20:00Z")), 10);
  assert.deepEqual(readInfo({ attributes: { a: 1, info: { b: 2 } } }), { a: 1, info: { b: 2 }, b: 2 });
});
test("editor builds ha-form and emits config-changed", () => {
  const ed = document.createElement("board-monitor-card-editor");
  document.body.appendChild(ed);
  ed.setConfig({ entity: "sensor.rpi_monitor_a" });
  const form = ed.querySelector("ha-form");
  assert.ok(form && form.schema.some((s) => s.name === "entity"));
  let cfg; ed.addEventListener("config-changed", (e) => (cfg = e.detail.config));
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { entity: "sensor.rpi_monitor_a", card_style: "glance", name: "" } } }));
  assert.equal(cfg.card_style, "glance");
  assert.ok(!("name" in cfg));
});
