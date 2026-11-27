export const info = {
  timestamp: new Date(Date.now() - 2 * 60000).toISOString(), rpi_model: "RPi 4 Model B r1.5", host_name: "pip2iotgw", fqdn: "pip2iotgw.home",
  ux_release: "bullseye", ux_updates: 3, up_time: "21:08", up_time_secs: 190000, fs_used_prcnt: 19, mem_used_prcnt: 70,
  cpu: { load_5min_prcnt: 12.5, number_cores: 4 }, throttle: ["throttled = 0x0", "Not throttled"], temperature_c: 65.2,
};
export function mockHass(over = {}) {
  const calls = [];
  return {
    calls,
    states: {
      "sensor.rpi_monitor_a": { state: info.timestamp, attributes: { friendly_name: "RPi monitor A", ...info } },
      "sensor.rpi_monitor_nested": { state: "unknown", attributes: { info: { ...info, host_name: "nested", fqdn: "nested.home" } } },
      "sensor.rpi_monitor_bad": { state: "unknown", attributes: { ux_release: "buster", ux_updates: 120, fs_used_prcnt: 90, mem_used_prcnt: 80, temperature_c: 85, host_name: "old", timestamp: "2020-01-01T00:00:00Z", throttle: ["throttled = 0x50005", "Under-voltage detected"] } },
      "sensor.plain": { state: "5", attributes: { friendly_name: "Plain" } },
      "sensor.xss": { state: "unknown", attributes: { host_name: "<img src=x onerror=alert(1)>", ux_release: "<b>x</b>", temperature_c: 30 } },
    },
    callService(...a) { calls.push(a); },
    ...over,
  };
}
