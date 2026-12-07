/** Optional synthesized audio. No downloads, timer loops, or simulation dependencies. */
export function createAudio() {
  let context, master, ambience, enabled = false, lastShot = 0;
  const drones = [];
  function initialize() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    if (!context) {
      context = new Audio(); master = context.createGain(); master.gain.value = 0; master.connect(context.destination);
      ambience = context.createGain(); ambience.gain.value = 0; ambience.connect(master);
      for (const frequency of [55, 82.41, 110.15]) {
        const oscillator = context.createOscillator(), gain = context.createGain();
        oscillator.frequency.value = frequency; gain.gain.value = .025;
        oscillator.connect(gain); gain.connect(ambience); oscillator.start(); drones.push(oscillator);
      }
    }
    context.resume().catch(() => {}); return true;
  }
  function tone(start, end, duration, volume = .1, type = 'sine') {
    if (!enabled || !context || context.state !== 'running') return;
    const oscillator = context.createOscillator(), gain = context.createGain(), now = context.currentTime;
    oscillator.type = type; oscillator.frequency.setValueAtTime(start, now); oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain); gain.connect(master); oscillator.start(); oscillator.stop(now + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  return {
    enable(value) {
      try { enabled = value && initialize(); } catch { enabled = false; }
      if (master) master.gain.setTargetAtTime(enabled ? .65 : 0, context.currentTime, .06);
      return enabled;
    },
    setActive(value) { if (ambience) ambience.gain.setTargetAtTime(value ? 1 : 0, context.currentTime, .3); },
    handle(events) {
      if (!enabled) return;
      for (const event of events) {
        if (event.type === 'shot' && context.currentTime - lastShot > .08) { tone(370, 120, .08, .045, 'triangle'); lastShot = context.currentTime; }
        if (event.type === 'soul') tone(850 + event.x % 200, 1200, .1, .035);
        if (event.type === 'hurt') tone(95, 35, .24, .16, 'sawtooth');
        if (['boss', 'bell'].includes(event.type)) { tone(82, 65, 1.3, .2); tone(245, 240, .7, .08); }
        if (['level', 'shrine', 'victory'].includes(event.type)) { tone(330, 660, .7, .1); tone(495, 990, .8, .06); }
        if (event.type === 'block') tone(720,430,.12,.035,'triangle');
        if (event.type === 'supply') {tone(440,880,.25,.06);tone(660,990,.3,.035);}
        if (event.type === 'lightning') tone(220,70,.14,.045,'triangle');
        if (event.type === 'death') tone(140, 25, 1.5, .15);
      }
    },
    dispose() { for (const oscillator of drones) oscillator.stop(); context?.close(); },
  };
}
