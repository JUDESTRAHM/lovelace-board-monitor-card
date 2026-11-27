/*!
 * Board Monitor Card for Home Assistant
 * MIT License. Independent implementation; no code from other cards.
 * Status card for a single-board computer that reports its health as attributes of one sensor
 * (the "monitor" sensor created by the RPi Reporter MQTT2HA daemon).
 */
const CARD_VERSION = "1.0.0";
// Reserved for a future optional supporter tier. Nothing is gated today.
const PRO_ENABLED = false;

const DEFAULTS = { card_style: "full", temp_scale: "C", show_title: true, show_os: true, show_updates: true, show_age: true, stale_minutes: 15 };
// Each severity list is [{from,to,color}], checked in order; no match = default text color.
const DEFAULT_SEVERITY = {
  temp: [{ from: 60, to: 79.99, color: "orange" }, { from: 80, to: 1000, color: "red" }],
  memory: [{ from: 61, to: 74.99, color: "orange" }, { from: 75, to: 100, color: "red" }],
  fs: [{ from: 61, to: 85.99, color: "orange" }, { from: 86, to: 100, color: "red" }],
  updates: [{ from: 25, to: 99, color: "orange" }, { from: 100, to: 100000, color: "red" }],
};
// Debian releases that no longer receive security updates (dates from the Debian release history).
const EOL_OS = ["wheezy", "jessie", "stretch", "buster"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const safeColor = (v) => (typeof v === "string" && /^[#\w\s(),.%\-]+$/.test(v) && !/url|expression|javascript/i.test(v) ? v : "");

export function severityColor(value, list, fallback = "") {
  if (value === null || !Array.isArray(list)) return fallback;
  for (const r of list) {
    const f = num(r && r.from), t = num(r && r.to), c = safeColor(r && r.color);
    if (f !== null && t !== null && c && value >= f && value <= t) return c;
  }
  return fallback;
}

// The reporter publishes its values under an "info" key; depending on the discovery template they land either
// directly in the attributes or one level down. Accept both.
export function readInfo(stateObj) {
  const a = (stateObj && stateObj.attributes) || {};
  if (a.info && typeof a.info === "object" && !Array.isArray(a.info)) return { ...a, ...a.info };
  return a;
}

export function formatUptime(info) {
  const secs = num(info.up_time_secs);
  if (secs !== null) {
    const d = Math.floor(secs / 86400), h = Math.floor((secs % 86400) / 3600), m = Math.floor((secs % 3600) / 60);
    return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
  return info.up_time ? String(info.up_time) : null;
}

export function ageMinutes(info, stateObj, now = Date.now()) {
  const candidates = [stateObj && stateObj.state, info.timestamp];
  for (const c of candidates) {
    const t = typeof c === "string" ? Date.parse(c) : NaN;
    if (Number.isFinite(t)) return Math.max(0, Math.round((now - t) / 60000));
  }
  return null;
}
const ageText = (m) => (m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`);

const ICONS = {
  temp: "M15 13V5a3 3 0 0 0-6 0v8a5 5 0 1 0 6 0Zm-3-9a1 1 0 0 1 1 1v3h-2V5a1 1 0 0 1 1-1Z",
  cpu: "M6 4h12v2h2v2h-2v3h2v2h-2v3h2v2h-2v2H6v-2H4v-2h2v-3H4v-2h2V8H4V6h2V4Zm2 4v8h8V8H8Z",
  memory: "M2 8h20v8h-1v3h-2v-3h-2v3h-2v-3h-2v3H9v-3H7v3H5v-3H2V8Zm2 2v4h16v-4H4Z",
  disk: "M12 3C7 3 3 4.8 3 7v10c0 2.2 4 4 9 4s9-1.8 9-4V7c0-2.2-4-4-9-4Zm0 2c4.1 0 7 1.2 7 2s-2.9 2-7 2-7-1.2-7-2 2.9-2 7-2Zm0 14c-4.1 0-7-1.2-7-2v-2.5c1.6 1 4.1 1.5 7 1.5s5.4-.5 7-1.5V17c0 .8-2.9 2-7 2Z",
};
const icon = (k, color) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"${color ? ` style="fill:${color}"` : ""}></path></svg>`;

const CSS = `
:host{display:block}
ha-card{display:block;padding:12px 16px}
.title{font-size:16px;font-weight:500;margin:0 0 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sub{font-size:12px;color:var(--secondary-text-color,#727272);margin-bottom:10px}
.row{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:14px}
.row .lbl{width:64px;color:var(--secondary-text-color,#727272);font-size:12px}
.bar{flex:1;height:8px;border-radius:4px;background:var(--divider-color,#8883);overflow:hidden}
.bar i{display:block;height:100%;background:var(--primary-color,#03a9f4)}
.val{min-width:52px;text-align:right;font-variant-numeric:tabular-nums}
.ic{width:18px;height:18px;flex:none}
.ic path{fill:var(--secondary-text-color,#727272)}
.foot{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:10px;font-size:12px;color:var(--secondary-text-color,#727272)}
.flag{color:var(--error-color,#db4437);font-weight:500}
.glance{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;font-size:14px}
.glance .g{display:flex;align-items:center;gap:4px}
.tap{cursor:pointer}
.tap:focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:2px}
.empty{padding:12px;font-size:12px;opacity:.7}
`;

export class BoardMonitorCard extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: "open" }); }
  static getConfigElement() { return document.createElement("board-monitor-card-editor"); }
  static getStubConfig(hass) {
    const e = hass && Object.keys(hass.states || {}).find((k) => k.startsWith("sensor.") && /monitor/.test(k));
    return { entity: e || "sensor.rpi_monitor_example" };
  }
  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    if (typeof config.entity !== "string" || !config.entity.includes(".")) throw new Error("Please define an entity");
    if (config.card_style && !["full", "glance"].includes(config.card_style)) throw new Error("card_style must be full or glance");
    this._config = { ...DEFAULTS, ...config };
    this._render();
  }
  set hass(h) { this._hass = h; this._render(); }
  get hass() { return this._hass; }
  getCardSize() { return this._config && this._config.card_style === "glance" ? 2 : 4; }
  _sev(key) {
    const own = this._config[`${key}_severity`];
    return Array.isArray(own) ? own : DEFAULT_SEVERITY[key];
  }
  _render() {
    const c = this._config, h = this._hass;
    if (!c || !h) return;
    const st = h.states[c.entity];
    if (!st) { this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="empty">Entity not found: ${esc(c.entity)}</div></ha-card>`; return; }
    const info = readInfo(st);
    const hasData = info.host_name !== undefined || info.temperature_c !== undefined || info.fs_used_prcnt !== undefined || info.mem_used_prcnt !== undefined || info.cpu !== undefined;
    if (!hasData) {
      this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="empty">${esc(c.entity)} has no reporter attributes. Point this card at the sensor named like sensor.rpi_monitor_&lt;host&gt;.</div></ha-card>`;
      return;
    }
    const f = c.temp_scale === "F";
    const tc = num(info.temperature_c);
    const temp = tc === null ? null : f ? tc * 9 / 5 + 32 : tc;
    const mem = num(info.mem_used_prcnt);
    const fs = num(info.fs_used_prcnt);
    const load = info.cpu && typeof info.cpu === "object" ? num(info.cpu.load_5min_prcnt) : null;
    const upd = num(info.ux_updates);
    const host = c.name || info.fqdn || info.host_name || c.entity;
    const model = info.rpi_model ? String(info.rpi_model) : "";
    const os = info.ux_release ? String(info.ux_release) : "";
    const eol = EOL_OS.includes(os.toLowerCase());
    const age = ageMinutes(info, st);
    const stale = age !== null && age > (num(c.stale_minutes) ?? 15);
    const uptime = formatUptime(info);
    const throttle = Array.isArray(info.throttle) ? info.throttle.map(String).filter((s) => !/not throttled/i.test(s) && !/^throttled\s*=\s*0x0$/i.test(s)) : [];
    const tcolor = severityColor(tc, this._sev("temp"));
    const mcolor = severityColor(mem, this._sev("memory"));
    const fcolor = severityColor(fs, this._sev("fs"));
    const ucolor = severityColor(upd, this._sev("updates"));
    const tt = temp === null ? "–" : `${temp.toFixed(1)}°${f ? "F" : "C"}`;
    const pct = (v) => (v === null ? "–" : `${Math.round(v * 10) / 10}%`);
    const style = (col) => (col ? ` style="color:${col}"` : "");
    const label = `${host}: temperature ${tt}, memory ${pct(mem)}, disk ${pct(fs)}`;
    const bar = (v, col) => `<div class="bar"><i style="width:${v === null ? 0 : Math.min(100, Math.max(0, v))}%${col ? `;background:${col}` : ""}"></i></div>`;
    let body;
    if (c.card_style === "glance") {
      body = `<div class="glance">
<span class="g">${icon("temp", tcolor)}<span${style(tcolor)}>${esc(tt)}</span></span>
<span class="g">${icon("cpu")}<span>${esc(pct(load))}</span></span>
<span class="g">${icon("memory", mcolor)}<span${style(mcolor)}>${esc(pct(mem))}</span></span>
<span class="g">${icon("disk", fcolor)}<span${style(fcolor)}>${esc(pct(fs))}</span></span>
${stale ? `<span class="flag">stale</span>` : ""}</div>`;
    } else {
      const foot = [];
      if (uptime) foot.push(`<span>up ${esc(uptime)}</span>`);
      if (c.show_os && os) foot.push(`<span${eol ? ' class="flag"' : ""}>${esc(os)}${eol ? " (no longer supported)" : ""}</span>`);
      if (c.show_updates && upd !== null) foot.push(`<span${style(ucolor)}>${upd} update${upd === 1 ? "" : "s"} pending</span>`);
      if (c.show_age && age !== null) foot.push(`<span${stale ? ' class="flag"' : ""}>reported ${esc(ageText(age))}</span>`);
      if (throttle.length) foot.push(`<span class="flag">${esc(throttle.join(", "))}</span>`);
      body = `<div class="row">${icon("temp", tcolor)}<span class="lbl">Temp</span>${bar(temp === null ? null : Math.min(100, tc), tcolor)}<span class="val"${style(tcolor)}>${esc(tt)}</span></div>
<div class="row">${icon("cpu")}<span class="lbl">CPU load</span>${bar(load)}<span class="val">${esc(pct(load))}</span></div>
<div class="row">${icon("memory", mcolor)}<span class="lbl">Memory</span>${bar(mem, mcolor)}<span class="val"${style(mcolor)}>${esc(pct(mem))}</span></div>
<div class="row">${icon("disk", fcolor)}<span class="lbl">Disk</span>${bar(fs, fcolor)}<span class="val"${style(fcolor)}>${esc(pct(fs))}</span></div>
${foot.length ? `<div class="foot">${foot.join("")}</div>` : ""}`;
    }
    const tap = !c.tap_action || c.tap_action.action !== "none";
    this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="${tap ? "tap" : ""}"${tap ? ' tabindex="0" role="button"' : ""} aria-label="${esc(label)}">
${c.show_title ? `<div class="title">${esc(host)}</div>${model && c.card_style !== "glance" ? `<div class="sub">${esc(model)}</div>` : ""}` : ""}${body}</div></ha-card>`;
    if (tap) {
      const box = this.shadowRoot.querySelector(".tap");
      box.addEventListener("click", () => this._action());
      box.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); this._action(); } });
    }
  }
  _action() {
    const c = this._config, h = this._hass;
    const a = c.tap_action || { action: "more-info" };
    switch (a.action || "more-info") {
      case "none": return;
      case "navigate":
        if (!a.navigation_path) return;
        window.history.pushState(null, "", a.navigation_path);
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
        return;
      case "url":
        if (a.url_path && /^https?:\/\//i.test(a.url_path)) window.open(a.url_path, "_blank", "noopener");
        return;
      case "call-service":
      case "perform-action": {
        const sv = a.service || a.perform_action;
        if (!sv || !sv.includes(".") || !h) return;
        const [d, s] = sv.split(".");
        h.callService(d, s, a.service_data || a.data || {}, a.target);
        return;
      }
      default:
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: a.entity || c.entity }, bubbles: true, composed: true }));
    }
  }
}

const EDITOR_SCHEMA = [
  { name: "entity", required: true, selector: { entity: { domain: "sensor" } } },
  { name: "name", selector: { text: {} } },
  { name: "card_style", selector: { select: { mode: "dropdown", options: [{ value: "full", label: "Full" }, { value: "glance", label: "Glance" }] } } },
  { name: "temp_scale", selector: { select: { mode: "dropdown", options: [{ value: "C", label: "Celsius" }, { value: "F", label: "Fahrenheit" }] } } },
  { type: "grid", name: "", schema: [
    { name: "show_title", selector: { boolean: {} } },
    { name: "show_os", selector: { boolean: {} } },
    { name: "show_updates", selector: { boolean: {} } },
    { name: "show_age", selector: { boolean: {} } },
  ] },
  { name: "stale_minutes", selector: { number: { min: 1, max: 10080, mode: "box" } } },
];

export class BoardMonitorCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._render(); }
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  _render() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => (s.name || "").replace(/_/g, " ");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const config = { ...(this._config || {}), ...(ev.detail.value || {}) };
        for (const k of Object.keys(config)) if (config[k] === "" || config[k] === undefined || config[k] === null) delete config[k];
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
      const note = document.createElement("p");
      note.textContent = "Severity colors (temp_severity, memory_severity, fs_severity, updates_severity) are set in YAML.";
      note.style.cssText = "font-size:12px;opacity:.7";
      this.appendChild(note);
    }
    this._form.hass = this._hass;
    this._form.schema = EDITOR_SCHEMA;
    this._form.data = { ...DEFAULTS, ...this._config };
  }
}

if (typeof customElements !== "undefined") {
  if (!customElements.get("board-monitor-card")) customElements.define("board-monitor-card", BoardMonitorCard);
  if (!customElements.get("board-monitor-card-editor")) customElements.define("board-monitor-card-editor", BoardMonitorCardEditor);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === "board-monitor-card")) {
    window.customCards.push({ type: "board-monitor-card", name: "Board Monitor Card", description: "Health status (temperature, CPU, memory, disk, OS, updates) of a single-board computer reported over MQTT.", preview: false });
  }
  console.info(`%c BOARD-MONITOR-CARD %c v${CARD_VERSION} `, "color:white;background:#43a047;font-weight:700", "color:#43a047;background:white");
}
