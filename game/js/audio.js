// Ember Hollow — tiny synthesized sounds. No audio files, no network.
var EH = window.EH || {};
window.EH = EH;

EH.audioCtx = null;

EH.ensureAudio = function () {
  try {
    if (!EH.audioCtx) EH.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (EH.audioCtx.state === 'suspended') EH.audioCtx.resume();
  } catch (e) { /* audio is optional */ }
};

EH.blip = function (freq, dur, type, gain) {
  try {
    EH.ensureAudio();
    if (!EH.audioCtx) return;
    var t = EH.audioCtx.currentTime;
    var osc = EH.audioCtx.createOscillator();
    var g = EH.audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.6), t + dur);
    g.gain.setValueAtTime(gain || 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(EH.audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) { /* ignore */ }
};

EH.audioChop = function () { EH.blip(180, 0.09, 'triangle', 0.09); EH.blip(90, 0.07, 'square', 0.04); };
EH.audioSwing = function () { EH.blip(320, 0.08, 'sine', 0.03); };
EH.audioHit = function () { EH.blip(140, 0.12, 'square', 0.07); };
EH.audioBite = function () { EH.blip(70, 0.25, 'sawtooth', 0.1); };
EH.audioEat = function () { EH.blip(520, 0.1, 'sine', 0.06); EH.blip(660, 0.12, 'sine', 0.05); };
EH.audioCraft = function () { EH.blip(440, 0.1, 'triangle', 0.07); EH.blip(587, 0.14, 'triangle', 0.06); };
EH.audioHowl = function () { EH.blip(620, 0.9, 'sine', 0.035); };
