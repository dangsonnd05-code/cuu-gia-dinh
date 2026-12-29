// Procedural Web Audio API horror foley & ambient engine — works 100% offline on PC & Mobile.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.rainGain = null;
    this.uvOsc = null;
    this.uvGain = null;
    this.initialized = false;
    this.voiceEnabled = true;
    this.viVoice = null;
    this.voiceManifest = null;
    this.voiceBuffers = {};
    this.voiceRawBuffers = {};
    this.currentVoiceSource = null;
    this._preloadVoiceAssets();
  }

  _preloadVoiceAssets() {
    fetch('assets/voices/voice_manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((manifest) => {
        if (!manifest) return;
        this.voiceManifest = manifest;
        const files = [...new Set(Object.values(manifest).map((m) => m.file))];
        files.forEach((file) => {
          fetch(`assets/voices/${file}`)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((ab) => {
              if (!ab) return;
              this.voiceRawBuffers[file] = ab;
              if (this.ctx) this._decodeVoiceFile(file, ab);
            })
            .catch(() => {});
        });
      })
      .catch(() => {});
  }

  _decodeVoiceFile(file, arrayBuffer) {
    if (!this.ctx || this.voiceBuffers[file]) return;
    this.ctx.decodeAudioData(arrayBuffer.slice(0))
      .then((decoded) => {
        this.voiceBuffers[file] = decoded;
      })
      .catch(() => {});
  }

  _pickVietnameseVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('vi')) ||
      voices.find((v) => /vietnam|tiếng việt/i.test(v.name || '')) ||
      null
    );
  }

  unlockVoice() {
    if (!('speechSynthesis' in window)) return;
    this.viVoice = this._pickVietnameseVoice();
    window.speechSynthesis.onvoiceschanged = () => {
      this.viVoice = this._pickVietnameseVoice();
    };
    try {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore if restricted
    }
  }

  stopSpeak() {
    if (this.currentVoiceSource) {
      try {
        this.currentVoiceSource.stop();
      } catch {
        // Ignore
      }
      this.currentVoiceSource = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  playVoiceClip(voiceId, filterMode = 'normal', fallbackSpeaker = '', fallbackText = '') {
    if (!this.voiceEnabled) return;
    this.stopSpeak();
    const meta = this.voiceManifest && voiceId ? this.voiceManifest[voiceId] : null;
    const buf = meta ? this.voiceBuffers[meta.file] : null;

    if (this.ctx && meta && buf) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;

        // Distinct per-character vocal timbre & EQ depending on voice source
        const isEdgeMale = meta.source === 'edge_male';
        const roleRates = isEdgeMale
          ? { son: 0.94, dang: 1.11, doctor: 0.89 }
          : { son: 0.84, dang: 0.92, doctor: 0.82, toan: 0.97, trang: 1.12 };
        src.playbackRate.value = roleRates[meta.role] || 1.0;

        const gain = this.ctx.createGain();
        gain.gain.value = filterMode === 'normal' ? 1.18 : 1.75;

        let tail = src;
        if (!isEdgeMale && (meta.role === 'son' || meta.role === 'dang')) {
          const lowBoost = this.ctx.createBiquadFilter();
          lowBoost.type = 'lowshelf';
          lowBoost.frequency.value = 210;
          lowBoost.gain.value = meta.role === 'son' ? 7 : 4;
          tail.connect(lowBoost);
          tail = lowBoost;
        } else if (meta.role === 'trang') {
          const highBoost = this.ctx.createBiquadFilter();
          highBoost.type = 'highshelf';
          highBoost.frequency.value = 2200;
          highBoost.gain.value = 4;
          tail.connect(highBoost);
          tail = highBoost;
        }

        if (filterMode === 'phone' || filterMode === 'radio') {
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = filterMode === 'phone' ? 1450 : 1220;
          bp.Q.value = filterMode === 'phone' ? 1.7 : 1.4;
          tail.connect(bp);
          bp.connect(gain);
        } else {
          tail.connect(gain);
        }
        gain.connect(this.master);
        if (typeof meta.start === 'number' && typeof meta.duration === 'number') {
          src.start(0, meta.start, meta.duration);
        } else {
          src.start(0);
        }
        this.currentVoiceSource = src;
        return;
      } catch {
        // Fall through to backup
      }
    }

    // If raw audio hasn't finished decoding yet on very first click, retry briefly before TTS fallback
    if (this.ctx && meta && !buf && this.voiceRawBuffers[meta.file]) {
      this._decodeVoiceFile(meta.file, this.voiceRawBuffers[meta.file]);
      setTimeout(() => {
        if (this.voiceBuffers[meta.file] && this.voiceEnabled) {
          this.playVoiceClip(voiceId, filterMode, fallbackSpeaker, fallbackText);
        }
      }, 320);
      return;
    }

    if (fallbackText) {
      this.speak(fallbackSpeaker, fallbackText);
    }
  }

  speak(speaker, text) {
    if (!this.voiceEnabled || !text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/\[.*?\]/g, '').trim();
      if (!clean) return;
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'vi-VN';
      if (!this.viVoice) this.viVoice = this._pickVietnameseVoice();
      if (this.viVoice) u.voice = this.viVoice;

      const s = (speaker || '').toLowerCase();
      if (s.includes('trang')) {
        u.pitch = 1.32;
        u.rate = 1.02;
      } else if (s.includes('đăng')) {
        u.pitch = 1.06;
        u.rate = 1.04;
      } else if (s.includes('toàn')) {
        u.pitch = 1.18;
        u.rate = 0.94;
      } else if (s.includes('bác sĩ') || s.includes('gương') || s.includes('đầu dây')) {
        u.pitch = 0.88;
        u.rate = 0.9;
      } else {
        // Bố Sơn
        u.pitch = 0.86;
        u.rate = 0.98;
      }
      u.volume = 0.95;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore TTS failures gracefully
    }
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);

    this._startAmbientRainAndDrone();
    this._setupUVHum();
    Object.entries(this.voiceRawBuffers).forEach(([file, ab]) => {
      this._decodeVoiceFile(file, ab);
    });
    this.initialized = true;
  }

  resumeIfNeeded() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _createNoiseBuffer(seconds = 2) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _startAmbientRainAndDrone() {
    // Rain on roof & windows
    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = this._createNoiseBuffer(3);
    rainSource.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920;
    filter.Q.value = 0.55;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.055;

    rainSource.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.master);
    rainSource.start();

    // Deep tense room sub-bass
    const drone = this.ctx.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = 44;
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.045;
    drone.connect(droneGain);
    droneGain.connect(this.master);
    drone.start();
  }

  _setupUVHum() {
    this.uvOsc = this.ctx.createOscillator();
    this.uvOsc.type = 'triangle';
    this.uvOsc.frequency.value = 118;
    this.uvGain = this.ctx.createGain();
    this.uvGain.gain.value = 0;
    this.uvOsc.connect(this.uvGain);
    this.uvGain.connect(this.master);
    this.uvOsc.start();
  }

  setUVHum(active) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    this.uvGain.gain.setTargetAtTime(active ? 0.025 : 0, now, 0.08);
  }

  playClick(pitch = 700) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // Footstep + organic wood floorboard creak ("két két")
  playFootstep(sprinting = false, onWood = true) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    // Heel thud
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.14);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = sprinting ? 410 : 300;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(sprinting ? 0.16 : 0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.13);

    // Subtle wood plank resonance
    if (onWood) {
      const thump = this.ctx.createOscillator();
      const tGain = this.ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(95 + Math.random() * 20, now);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.08);
      tGain.gain.setValueAtTime(0.08, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      thump.connect(tGain);
      tGain.connect(this.master);
      thump.start(now);
      thump.stop(now + 0.095);

      // 32% chance a loose floorboard creaks underfoot!
      if (Math.random() < 0.32) {
        this.playFloorCreak(0.32 + Math.random() * 0.25);
      }
    }
  }

  // Creaking wooden floorboard ("sàn gỗ két két")
  playFloorCreak(duration = 0.45, volume = 0.085) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const baseF = 145 + Math.random() * 65;
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.linearRampToValueAtTime(baseF * 0.78, now + duration * 0.55);
    osc.frequency.linearRampToValueAtTime(baseF * 0.96, now + duration);

    // Irregular stick-slip LFO modulation
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 18 + Math.random() * 14;
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 540 + Math.random() * 220;
    bp.Q.value = 7.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.06);
    gain.gain.setValueAtTime(volume * 0.85, now + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.master);

    lfo.start(now);
    osc.start(now);
    lfo.stop(now + duration + 0.02);
    osc.stop(now + duration + 0.02);
  }

  // Heavy wooden door latch + long eerie hinge creak ("cửa mở kẽo kẹt")
  playDoorCreak() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    // 1. Latch click
    this.playClick(520);

    // 2. Long resonant hinge groan
    const dur = 0.95;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now + 0.06);
    osc.frequency.linearRampToValueAtTime(165, now + 0.45);
    osc.frequency.linearRampToValueAtTime(215, now + 0.8);
    osc.frequency.linearRampToValueAtTime(140, now + dur);

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(24, now + 0.06);
    lfo.frequency.linearRampToValueAtTime(11, now + dur);
    lfoGain.gain.value = 34;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 680;
    bp.Q.value = 6.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now + 0.05);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.16);
    gain.gain.setValueAtTime(0.11, now + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.master);

    lfo.start(now + 0.06);
    osc.start(now + 0.06);
    lfo.stop(now + dur + 0.03);
    osc.stop(now + dur + 0.03);
  }

  // Rattling locked doorknob
  playDoorLockedRattle() {
    if (!this.initialized) return;
    [0, 0.11, 0.22].forEach((off, idx) => {
      setTimeout(() => {
        this.playClick(idx === 1 ? 260 : 320);
      }, off * 1000);
    });
  }

  // Classic twin-bell rotary telephone ring ("Reng-reng... Reng-reng")
  playPhoneRing() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    [0, 0.42].forEach((burstOffset) => {
      const dur = 0.3;
      const t0 = now + burstOffset;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.value = 880;
      osc2.frequency.value = 1175;

      // Hammer trill modulation (22 Hz)
      const trill = this.ctx.createOscillator();
      const trillGain = this.ctx.createGain();
      trill.frequency.value = 22;
      trillGain.gain.value = 0.06;

      const mixGain = this.ctx.createGain();
      mixGain.gain.setValueAtTime(0.07, t0);
      mixGain.gain.setValueAtTime(0.07, t0 + dur - 0.04);
      mixGain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      trill.connect(trillGain);
      trillGain.connect(mixGain.gain);

      osc1.connect(mixGain);
      osc2.connect(mixGain);
      mixGain.connect(this.master);

      osc1.start(t0);
      osc2.start(t0);
      trill.start(t0);
      osc1.stop(t0 + dur + 0.01);
      osc2.stop(t0 + dur + 0.01);
      trill.stop(t0 + dur + 0.01);
    });
  }

  // Lifting heavy bakelite phone handset + eerie hospital monitor line static
  playPhonePickup() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;

    // Bakelite clack
    this.playClick(340);
    setTimeout(() => this.playClick(490), 75);

    // Telephone line hiss
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this._createNoiseBuffer(2.4);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 1.4;
    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(0.001, now + 0.12);
    hGain.gain.linearRampToValueAtTime(0.05, now + 0.25);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
    hiss.connect(bp);
    bp.connect(hGain);
    hGain.connect(this.master);
    hiss.start(now + 0.1);
    hiss.stop(now + 2.45);

    // Subtle hospital pulse beeps over the phone line
    [0.45, 1.25, 2.05].forEach((offset) => {
      const b = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      b.type = 'sine';
      b.frequency.value = 985;
      bGain.gain.setValueAtTime(0.045, now + offset);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      b.connect(bGain);
      bGain.connect(this.master);
      b.start(now + offset);
      b.stop(now + offset + 0.15);
    });
  }

  // Wooden knocks from inside Trang's locked wardrobe
  playWoodKnock(count = 3) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.24;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165 - i * 8, t);
      osc.frequency.exponentialRampToValueAtTime(68, t + 0.08);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.11);
    }
  }

  // Paper / diary rustle
  playPaperRustle() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.28);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2600;
    hp.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.28);
  }

  // Heavy circuit breaker clunk + power surge hum
  playPowerRestore() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    this.playClick(210);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
    gain.gain.setValueAtTime(0.12, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now + 0.05);
    osc.stop(now + 0.92);
  }

  // Shattering glass sanctuary when rescuing Mẹ Toàn
  playGlassShatter() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.7);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.7);

    // High crystalline shards
    [1950, 2650, 3420, 4180].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.07, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.25);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.26);
    });
  }

  // Distant clock tick
  playClockTick() {
    if (!this.initialized) return;
    this.playClick(1150);
  }

  playThunder() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(2.4);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 2.2);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 2.4);
  }

  playHeartbeat() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    [0, 0.22].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 62 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.16);
      gain.gain.setValueAtTime(idx === 0 ? 0.28 : 0.19, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.19);
    });
  }

  playStinger() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const freqs = [233, 247, 466];
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.92, now + 1.1);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.25);
    });
  }

  playNote(freq, duration = 0.45) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playUnlock() {
    if (!this.initialized) return;
    this.playNote(523.25, 0.18);
    setTimeout(() => this.playNote(659.25, 0.22), 110);
    setTimeout(() => this.playNote(783.99, 0.36), 220);
  }

  playError() {
    if (!this.initialized) return;
    this.playNote(155, 0.22);
    setTimeout(() => this.playNote(138, 0.28), 140);
  }

  playRadioBurst(clarity = 0) {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.18);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.01, (1 - clarity) * 0.12), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.17);

    if (clarity > 0.75) {
      this.playNote(440, 0.2);
    }
  }
}

export const sound = new SoundEngine();
