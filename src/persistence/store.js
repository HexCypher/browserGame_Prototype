/** Storage is injected. Failure is a result, never an exception that stops the game. */
export function createStore({ storage, key, version, validate }) {
  return {
    load() {
      if (!storage) return { status: 'unavailable', value: null };
      let raw;
      try { raw = storage.getItem(key); } catch { return { status: 'unavailable', value: null }; }
      if (raw === null) return { status: 'empty', value: null };
      try {
        const envelope = JSON.parse(raw);
        if (!envelope || envelope.version !== version) return { status: 'incompatible', value: null };
        if (!validate(envelope.data)) return { status: 'invalid', value: null };
        return { status: 'loaded', value: envelope.data };
      } catch { return { status: 'invalid', value: null }; }
    },
    save(value) {
      if (!validate(value)) return { status: 'invalid' };
      if (!storage) return { status: 'unavailable' };
      try { storage.setItem(key, JSON.stringify({ version, data: value })); return { status: 'saved' }; }
      catch { return { status: 'unavailable' }; }
    },
  };
}
