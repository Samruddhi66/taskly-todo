(function () {
  "use strict";

  var MUSIC_KEY = "taskly.music";
  var MUSIC_SOUNDS = ["lofi", "rain", "waves", "brown"];

  var musicToggle = document.getElementById("musicToggle");
  var musicButtons = document.querySelectorAll(".chip[data-sound]");
  var musicVolumeInput = document.getElementById("musicVolume");

  if (!musicToggle || !musicButtons.length || !musicVolumeInput) return;

  /* ---------- Study music: gentle sounds made on the device ---------- */

  var music = { sound: "lofi", volume: 0.6, playing: false };
  var audioCtx = null;
  var musicGain = null;
  var musicVoices = [];
  var noiseBuffers = {};

  function readMusic() {
    var state = { sound: "lofi", volume: 0.6 };
    try {
      var raw = localStorage.getItem(MUSIC_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object") {
        var sound = String(parsed.sound);
        if (MUSIC_SOUNDS.indexOf(sound) !== -1) state.sound = sound;
        var volume = Number(parsed.volume);
        if (isFinite(volume) && volume >= 0 && volume <= 1) state.volume = volume;
      }
    } catch (err) {
      /* ignore broken storage */
    }
    return state;
  }

  function saveMusic() {
    try {
      localStorage.setItem(
        MUSIC_KEY,
        JSON.stringify({ sound: music.sound, volume: music.volume })
      );
    } catch (err) {
      /* storage blocked: the music still plays this session */
    }
  }

  function audioContext() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
      } catch (err) {
        return null;
      }
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  /* One 4-second noise buffer, reused by every sound. */
  function noiseBuffer(ctx, kind) {
    if (noiseBuffers[kind]) return noiseBuffers[kind];
    var length = Math.floor(ctx.sampleRate * 4);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var last = 0;
    for (var i = 0; i < length; i += 1) {
      var white = Math.random() * 2 - 1;
      if (kind === "brown") {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = white;
      }
    }
    noiseBuffers[kind] = buffer;
    return buffer;
  }

  function addNoise(ctx, out, kind, options) {
    var source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx, kind);
    source.loop = true;

    var filter = ctx.createBiquadFilter();
    filter.type = options.type || "lowpass";
    filter.frequency.value = options.frequency || 800;
    filter.Q.value = options.q || 0.5;

    var voice = ctx.createGain();
    voice.gain.value = options.gain || 0.2;

    source.connect(filter);
    filter.connect(voice);
    voice.connect(out);
    source.start();
    musicVoices.push(source, filter, voice);

    if (options.sweep) {
      var lfo = ctx.createOscillator();
      lfo.frequency.value = options.sweep.rate;
      var depth = ctx.createGain();
      depth.gain.value = options.sweep.depth;
      lfo.connect(depth);
      depth.connect(filter.frequency);
      lfo.start();
      musicVoices.push(lfo, depth);
    }
  }

  function startLofi(ctx, out) {
    var notes = [196.0, 246.94, 293.66, 392.0]; /* G major 7, warm and calm */
    var pad = ctx.createGain();
    pad.gain.value = 0.0001;

    var warmth = ctx.createBiquadFilter();
    warmth.type = "lowpass";
    warmth.frequency.value = 1000;

    pad.connect(warmth);
    warmth.connect(out);

    notes.forEach(function (freq, index) {
      var osc = ctx.createOscillator();
      osc.type = index % 2 === 0 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = (index - 1.5) * 5;

      var voice = ctx.createGain();
      voice.gain.value = 0.07;

      var drift = ctx.createOscillator();
      drift.frequency.value = 0.05 + index * 0.013;
      var driftDepth = ctx.createGain();
      driftDepth.gain.value = 0.025;
      drift.connect(driftDepth);
      driftDepth.connect(voice.gain);
      drift.start();

      osc.connect(voice);
      voice.connect(pad);
      osc.start();
      musicVoices.push(osc, drift, driftDepth, voice);
    });

    pad.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 2.5);
    musicVoices.push(warmth, pad);

    /* a whisper of vinyl air on top */
    addNoise(ctx, out, "white", {
      type: "bandpass",
      frequency: 2200,
      q: 0.6,
      gain: 0.01
    });
  }

  function startRain(ctx, out) {
    addNoise(ctx, out, "white", { type: "highpass", frequency: 900, q: 0.4, gain: 0.14 });
    addNoise(ctx, out, "white", { type: "bandpass", frequency: 3400, q: 0.5, gain: 0.05 });
    addNoise(ctx, out, "brown", { type: "lowpass", frequency: 520, gain: 0.1 });
  }

  function startWaves(ctx, out) {
    var swell = ctx.createGain();
    swell.gain.value = 0.16;
    swell.connect(out);

    addNoise(ctx, swell, "brown", {
      type: "lowpass",
      frequency: 520,
      q: 0.7,
      gain: 0.5,
      sweep: { rate: 0.08, depth: 260 }
    });

    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    var depth = ctx.createGain();
    depth.gain.value = 0.12;
    lfo.connect(depth);
    depth.connect(swell.gain);
    lfo.start();
    musicVoices.push(lfo, depth, swell);
  }

  function startBrown(ctx, out) {
    addNoise(ctx, out, "brown", {
      type: "lowpass",
      frequency: 420,
      q: 0.7,
      gain: 0.5,
      sweep: { rate: 0.03, depth: 80 }
    });
  }

  function stopMusicVoices(fadeOut) {
    var voices = musicVoices;
    var master = musicGain;
    musicVoices = [];
    musicGain = null;

    var now = audioCtx ? audioCtx.currentTime : 0;
    if (fadeOut && master) {
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      } catch (err) {
        /* ignore */
      }
    }

    window.setTimeout(
      function () {
        voices.forEach(function (node) {
          try {
            if (typeof node.stop === "function") node.stop();
            if (typeof node.disconnect === "function") node.disconnect();
          } catch (err) {
            /* already stopped */
          }
        });
      },
      fadeOut ? 400 : 0
    );
  }

  function startMusic() {
    var ctx = audioContext();
    if (!ctx) return false;

    stopMusicVoices(false);

    var gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(ctx.destination);
    musicGain = gain;

    if (music.sound === "rain") startRain(ctx, gain);
    else if (music.sound === "waves") startWaves(ctx, gain);
    else if (music.sound === "brown") startBrown(ctx, gain);
    else startLofi(ctx, gain);

    var level = 0.9 * Math.max(0, Math.min(1, music.volume));
    gain.gain.linearRampToValueAtTime(level, ctx.currentTime + 1.2);
    return true;
  }

  function renderMusic() {
    musicToggle.textContent = music.playing ? "Pause" : "Play";
    musicToggle.setAttribute("aria-pressed", music.playing ? "true" : "false");
    musicToggle.classList.toggle("playing", music.playing);

    Array.prototype.forEach.call(musicButtons, function (button) {
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("data-sound") === music.sound ? "true" : "false"
      );
    });

    musicVolumeInput.value = String(Math.round(music.volume * 100));
  }

  musicToggle.addEventListener("click", function () {
    if (music.playing) {
      music.playing = false;
      stopMusicVoices(true);
      renderMusic();
      return;
    }

    if (!startMusic()) {
      musicToggle.textContent = "No audio";
      return;
    }

    music.playing = true;
    renderMusic();
  });

  Array.prototype.forEach.call(musicButtons, function (button) {
    button.addEventListener("click", function () {
      var chosen = button.getAttribute("data-sound");
      if (MUSIC_SOUNDS.indexOf(chosen) === -1) return;
      music.sound = chosen;
      saveMusic();
      if (music.playing) startMusic();
      renderMusic();
    });
  });

  musicVolumeInput.addEventListener("input", function () {
    var value = Number(musicVolumeInput.value);
    music.volume = isFinite(value) ? Math.max(0, Math.min(1, value / 100)) : 0.6;

    if (music.playing && musicGain && audioCtx) {
      try {
        musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
        musicGain.gain.setTargetAtTime(0.9 * music.volume, audioCtx.currentTime, 0.05);
      } catch (err) {
        /* ignore */
      }
    }

    saveMusic();
  });

  var savedMusic = readMusic();
  music.sound = savedMusic.sound;
  music.volume = savedMusic.volume;
  renderMusic();
})();
