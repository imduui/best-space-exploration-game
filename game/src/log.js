// Starlight Salvage — the discovery log: what the pilot found, in order.
// One clear job: record and hand out log entries for the HUD panel.

export function createLog() {
  const entries = [];

  return {
    add(text) {
      entries.push(text);
      if (entries.length > 40) entries.shift();
    },
    recent(count) {
      return entries.slice(-count);
    },
    get count() {
      return entries.length;
    },
  };
}
