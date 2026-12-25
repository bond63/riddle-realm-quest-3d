/* ============================================================================
   THE RIDDLE REALM QUEST 3D — COZY ACOUSTIC & FOLEY AUDIO ENGINE (v4 Modular)
   File: audio.js
   - Replaces the 380ms polyphonic ringtone melody with warm, low-pass filtered
     felt-piano & kalimba chords bathed in soft valley echo.
   - Replaces repetitive beep footsteps with soft, pitch-varied wooden trail steps.
   - Defaults Nature Breeze OFF so phone/laptop speakers never have background hiss.
   - Automatically ducks background music volume while reading Trail Stories.
   ============================================================================ */

let audioCtx = null;
let masterGain = null;
let natureBusGain = null;
let musicBusGain = null;
let sfxBusGain = null;
let reverbSendGain = null;
let noiseBufferCache = null;

window.soundEnabled = true;
window.musicEnabled = false;
window.natureEnabled = false; // Default OFF so there is zero static/noise hiss on load
window.masterVolume = 0.8;

let currentAudioBiome = 'valley';
let isReadingDucked = false;
let musicSchedulerTimer = null;
let birdChirpTimer = null;
let activeNatureNodes = [];

function ensureAudioContext() {
    const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxClass) return null;

    if (!audioCtx) {
        audioCtx = new AudioCtxClass();

        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
        compressor.knee.setValueAtTime(18, audioCtx.currentTime);
        compressor.ratio.setValueAtTime(4, audioCtx.currentTime);
        compressor.attack.setValueAtTime(0.01, audioCtx.currentTime);
        compressor.release.setValueAtTime(0.25, audioCtx.currentTime);
        compressor.connect(audioCtx.destination);

        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(window.masterVolume, audioCtx.currentTime);
        masterGain.connect(compressor);

        natureBusGain = audioCtx.createGain();
        natureBusGain.gain.setValueAtTime(window.natureEnabled ? 0.16 : 0.0001, audioCtx.currentTime);
        natureBusGain.connect(masterGain);

        musicBusGain = audioCtx.createGain();
        musicBusGain.gain.setValueAtTime(window.musicEnabled ? 0.40 : 0.0001, audioCtx.currentTime);
        musicBusGain.connect(masterGain);

        sfxBusGain = audioCtx.createGain();
        sfxBusGain.gain.setValueAtTime(window.soundEnabled ? 0.88 : 0.0001, audioCtx.currentTime);
        sfxBusGain.connect(masterGain);

        // Warm Mountain Valley Delay/Reverb
        reverbSendGain = audioCtx.createGain();
        reverbSendGain.gain.setValueAtTime(0.26, audioCtx.currentTime);

        const delayA = audioCtx.createDelay(1.0);
        const delayB = audioCtx.createDelay(1.0);
        delayA.delayTime.setValueAtTime(0.18, audioCtx.currentTime);
        delayB.delayTime.setValueAtTime(0.31, audioCtx.currentTime);

        const dampFilter = audioCtx.createBiquadFilter();
        dampFilter.type = 'lowpass';
        dampFilter.frequency.setValueAtTime(1250, audioCtx.currentTime);

        const feedbackGain = audioCtx.createGain();
        feedbackGain.gain.setValueAtTime(0.24, audioCtx.currentTime);

        reverbSendGain.connect(delayA);
        delayA.connect(dampFilter);
        dampFilter.connect(delayB);
        delayB.connect(feedbackGain);
        feedbackGain.connect(delayA);

        dampFilter.connect(masterGain);
        delayB.connect(masterGain);

        if (window.natureEnabled) {
            startBiomeNatureBed(currentAudioBiome);
        }
    }

    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

function getWarmNoiseBuffer() {
    if (!audioCtx) return null;
    if (noiseBufferCache) return noiseBufferCache;

    const sampleRate = audioCtx.sampleRate;
    const length = sampleRate * 4;
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 2.4;
    }
    noiseBufferCache = buffer;
    return buffer;
}

function stopBiomeNatureBed() {
    activeNatureNodes.forEach(node => {
        try {
            if (typeof node.stop === 'function') node.stop();
            if (typeof node.disconnect === 'function') node.disconnect();
        } catch (e) {}
    });
    activeNatureNodes = [];
    if (birdChirpTimer) {
        clearTimeout(birdChirpTimer);
        birdChirpTimer = null;
    }
}

function startBiomeNatureBed(biome = 'valley') {
    currentAudioBiome = biome || 'valley';
    if (!audioCtx || !window.natureEnabled) return;

    stopBiomeNatureBed();
    const noiseBuf = getWarmNoiseBuffer();
    if (!noiseBuf) return;

    const now = audioCtx.currentTime;
    const windSrc = audioCtx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;

    const windFilter = audioCtx.createBiquadFilter();
    const highCut = audioCtx.createBiquadFilter();
    highCut.type = 'lowpass';
    highCut.frequency.setValueAtTime(520, now);

    const windGain = audioCtx.createGain();
    const lfo = audioCtx.createOscillator();
    const lfoDepth = audioCtx.createGain();

    if (currentAudioBiome === 'coast') {
        windFilter.type = 'lowpass';
        windFilter.frequency.setValueAtTime(280, now);
        windGain.gain.setValueAtTime(0.24, now);
        lfo.frequency.setValueAtTime(0.12, now);
        lfoDepth.gain.setValueAtTime(130, now);
    } else {
        windFilter.type = 'bandpass';
        windFilter.frequency.setValueAtTime(230, now);
        windFilter.Q.setValueAtTime(1.1, now);
        windGain.gain.setValueAtTime(0.18, now);
        lfo.frequency.setValueAtTime(0.09, now);
        lfoDepth.gain.setValueAtTime(65, now);
    }

    lfo.type = 'sine';
    lfo.connect(lfoDepth);
    lfoDepth.connect(windFilter.frequency);

    windSrc.connect(windFilter);
    windFilter.connect(highCut);
    highCut.connect(windGain);
    windGain.connect(natureBusGain);

    windSrc.start(now);
    lfo.start(now);
    activeNatureNodes.push(windSrc, windFilter, highCut, windGain, lfo, lfoDepth);

    if (currentAudioBiome !== 'gorge') {
        scheduleDistantWoodlandBird();
    }
}

function scheduleDistantWoodlandBird() {
    if (birdChirpTimer) clearTimeout(birdChirpTimer);
    if (!window.natureEnabled) return;

    const delayMs = 8500 + Math.random() * 10000;
    birdChirpTimer = setTimeout(() => {
        if (audioCtx && audioCtx.state === 'running' && window.natureEnabled && !isReadingDucked) {
            playSoftBirdCall();
        }
        scheduleDistantWoodlandBird();
    }, delayMs);
}

function playSoftBirdCall() {
    if (!audioCtx || !natureBusGain) return;
    const now = audioCtx.currentTime;
    const baseFreq = 1850 + Math.random() * 420;
    [0, 0.16].forEach((offset, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * (i === 0 ? 1 : 1.12), now + offset);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * (i === 0 ? 1.22 : 0.95), now + offset + 0.11);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.035, now + offset + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.13);
        osc.connect(gain);
        gain.connect(natureBusGain);
        if (reverbSendGain) gain.connect(reverbSendGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
    });
}

function setAudioBiome(biome) {
    if (!biome || biome === currentAudioBiome) return;
    currentAudioBiome = biome;
    if (audioCtx && window.natureEnabled) {
        startBiomeNatureBed(biome);
    }
}

// Warm Pentatonic & Lydian Felt-Piano / Kalimba Voicings (Minecraft / Breath of the Wild vibe)
const COZY_CHORD_VOICINGS = [
    [261.63, 329.63, 392.00, 493.88],
    [220.00, 261.63, 329.63, 392.00],
    [174.61, 261.63, 329.63, 440.00],
    [196.00, 293.66, 392.00, 493.88],
    [293.66, 349.23, 440.00, 523.25],
    [261.63, 392.00, 440.00, 587.33]
];

function playWarmFeltNote(freq, duration = 2.2, peakGain = 0.085, delay = 0, targetBus = null) {
    if (!audioCtx || window.masterVolume <= 0) return;
    const now = audioCtx.currentTime + delay;
    const bus = targetBus || musicBusGain || masterGain;

    const oscMain = audioCtx.createOscillator();
    const oscSoft = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    oscMain.type = 'triangle';
    oscMain.frequency.setValueAtTime(freq, now);
    oscSoft.type = 'sine';
    oscSoft.frequency.setValueAtTime(freq * 0.5, now);

    // Warm low-pass filter envelope removes all metallic ringtone buzz
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + duration * 0.85);
    filter.Q.setValueAtTime(0.65, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.032);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const subGain = audioCtx.createGain();
    subGain.gain.setValueAtTime(0.34, now);

    oscMain.connect(filter);
    oscSoft.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);

    gain.connect(bus);
    if (reverbSendGain) gain.connect(reverbSendGain);

    oscMain.start(now);
    oscSoft.start(now);
    oscMain.stop(now + duration + 0.05);
    oscSoft.stop(now + duration + 0.05);
}

function scheduleNextCozyChord() {
    if (musicSchedulerTimer) clearTimeout(musicSchedulerTimer);
    if (!window.musicEnabled) return;

    const waitMs = 4800 + Math.random() * 4200;
    musicSchedulerTimer = setTimeout(() => {
        if (window.musicEnabled && audioCtx && audioCtx.state === 'running') {
            if (Math.random() > 0.18) {
                const chord = COZY_CHORD_VOICINGS[Math.floor(Math.random() * COZY_CHORD_VOICINGS.length)];
                const noteCount = Math.random() > 0.45 ? 3 : 4;
                let offset = 0;
                for (let i = 0; i < noteCount; i++) {
                    playWarmFeltNote(chord[i], 2.7 + Math.random() * 0.8, 0.06 + Math.random() * 0.022, offset, musicBusGain);
                    offset += 0.08 + Math.random() * 0.065;
                }
            }
        }
        scheduleNextCozyChord();
    }, waitMs);
}

function playWoodClack(delay = 0, basePitch = 390, volume = 0.14) {
    if (!audioCtx || !sfxBusGain) return;
    const now = audioCtx.currentTime + delay;
    const jitter = 0.92 + Math.random() * 0.16;

    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(basePitch * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.045);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(880, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBusGain);
    osc.start(now);
    osc.stop(now + 0.065);
}

function playSoftNoiseBurst(delay = 0, duration = 0.06, centerFreq = 560, volume = 0.10) {
    if (!audioCtx || !sfxBusGain) return;
    const buf = getWarmNoiseBuffer();
    if (!buf) return;

    const now = audioCtx.currentTime + delay;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq * (0.9 + Math.random() * 0.2), now);
    filter.Q.setValueAtTime(1.3, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBusGain);
    src.start(now, Math.random() * 2.5, duration + 0.02);
}

function playSfx(kind, step) {
    if (!window.soundEnabled || window.masterVolume <= 0) return;
    ensureAudioContext();
    if (!audioCtx) return;

    if (kind === 'step') {
        // Organic trail footstep (soft dirt crunch + low wooden tap, zero melodic beep!)
        playSoftNoiseBurst(0, 0.055, 540, 0.11);
        playWoodClack(0.004, 175, 0.085);
    } else if (kind === 'combo') {
        // Gem chain: every gem in a row climbs one note up a happy pentatonic scale
        const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
        const n = scale[Math.min(scale.length - 1, Math.max(0, step || 0))];
        playWarmFeltNote(523.25 * Math.pow(2, n / 12), 0.32, 0.12, 0, sfxBusGain);
    } else if (kind === 'click') {
        playWoodClack(0, 500, 0.065);
    } else if (kind === 'dice') {
        playWoodClack(0.02, 470, 0.15);
        playWoodClack(0.10, 430, 0.13);
        playWoodClack(0.21, 395, 0.12);
        playWoodClack(0.35, 360, 0.11);
        playWoodClack(0.52, 330, 0.085);
        playWoodClack(0.68, 305, 0.055);
    } else if (kind === 'correct') {
        [523.25, 659.25, 783.99].forEach((f, idx) => {
            playWarmFeltNote(f, 0.72, 0.115, idx * 0.075, sfxBusGain);
        });
    } else if (kind === 'wrong') {
        playWoodClack(0, 235, 0.13);
        playWoodClack(0.14, 180, 0.12);
    } else if (kind === 'summit') {
        [261.63, 329.63, 392.00, 523.25, 659.25, 783.99].forEach((f, idx) => {
            playWarmFeltNote(f, 1.35, 0.11, idx * 0.085, sfxBusGain);
        });
    } else if (kind === 'sparkle') {
        playWarmFeltNote(659.25, 0.55, 0.085, 0, sfxBusGain);
        playWarmFeltNote(987.77, 0.65, 0.075, 0.08, sfxBusGain);
    } else if (kind === 'gravel') {
        playSoftNoiseBurst(0, 0.17, 410, 0.16);
        playSoftNoiseBurst(0.1, 0.21, 300, 0.13);
    } else if (kind === 'cheer') {
        playWarmFeltNote(587.33, 0.45, 0.085, 0, sfxBusGain);
        playWarmFeltNote(880.00, 0.55, 0.085, 0.09, sfxBusGain);
    } else if (kind === 'water') {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.10, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(gain);
        gain.connect(sfxBusGain);
        osc.start(now);
        osc.stop(now + 0.2);
    }
}

function duckMusicForReading(shouldDuck) {
    isReadingDucked = Boolean(shouldDuck);
    if (!audioCtx || !musicBusGain) return;
    const now = audioCtx.currentTime;
    const baseLevel = window.musicEnabled ? 0.40 : 0.0001;
    const targetLevel = (window.musicEnabled && isReadingDucked) ? 0.14 : baseLevel;
    musicBusGain.gain.cancelScheduledValues(now);
    musicBusGain.gain.setValueAtTime(Math.max(0.0001, musicBusGain.gain.value), now);
    musicBusGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, targetLevel), now + 0.7);
}

function updateAudioButtons() {
    const natTop = document.getElementById('nature-toggle-btn');
    const musTop = document.getElementById('music-toggle-btn');
    const sfxTop = document.getElementById('sound-toggle-btn');
    const natPause = document.getElementById('pause-nature-btn');
    const musPause = document.getElementById('pause-music-btn');
    const sfxPause = document.getElementById('pause-sfx-btn');
    const slider = document.getElementById('volume-slider');
    const pct = document.getElementById('volume-pct-label');

    if (natTop) {
        natTop.classList.toggle('is-off', !window.natureEnabled);
        natTop.title = `Nature breeze: ${window.natureEnabled ? 'on' : 'off'}`;
    }
    if (musTop) {
        musTop.textContent = window.musicEnabled ? '🎶' : '🎵';
        musTop.classList.toggle('is-off', !window.musicEnabled);
        musTop.title = `Cozy music: ${window.musicEnabled ? 'on' : 'off'}`;
    }
    if (sfxTop) {
        sfxTop.textContent = window.soundEnabled ? '🔊' : '🔇';
        sfxTop.classList.toggle('is-off', !window.soundEnabled);
        sfxTop.title = `Sound effects: ${window.soundEnabled ? 'on' : 'off'}`;
    }

    if (natPause) {
        natPause.textContent = `🌲 Breeze: ${window.natureEnabled ? 'On' : 'Off'}`;
        natPause.classList.toggle('is-selected', window.natureEnabled);
    }
    if (musPause) {
        musPause.textContent = `🎵 Chords: ${window.musicEnabled ? 'On' : 'Off'}`;
        musPause.classList.toggle('is-selected', window.musicEnabled);
    }
    if (sfxPause) {
        sfxPause.textContent = `🔊 SFX: ${window.soundEnabled ? 'On' : 'Off'}`;
        sfxPause.classList.toggle('is-selected', window.soundEnabled);
    }

    const volPct = Math.round(window.masterVolume * 100);
    if (slider) slider.value = volPct;
    if (pct) pct.textContent = `${volPct}%`;
}

function toggleNatureAmbience() {
    window.natureEnabled = !window.natureEnabled;
    ensureAudioContext();
    if (audioCtx && natureBusGain) {
        const now = audioCtx.currentTime;
        natureBusGain.gain.cancelScheduledValues(now);
        natureBusGain.gain.setTargetAtTime(window.natureEnabled ? 0.16 : 0.0001, now, 0.25);
        if (window.natureEnabled) startBiomeNatureBed(currentAudioBiome);
        else stopBiomeNatureBed();
    }
    updateAudioButtons();
    if (typeof window.saveExpeditionToLocal === 'function') window.saveExpeditionToLocal();
}

function toggleMusic() {
    window.musicEnabled = !window.musicEnabled;
    ensureAudioContext();
    if (audioCtx && musicBusGain) {
        const now = audioCtx.currentTime;
        const target = window.musicEnabled ? (isReadingDucked ? 0.14 : 0.40) : 0.0001;
        musicBusGain.gain.cancelScheduledValues(now);
        musicBusGain.gain.setTargetAtTime(target, now, 0.25);
    }
    if (window.musicEnabled) {
        playWarmFeltNote(261.63, 2.2, 0.075, 0.04, musicBusGain);
        playWarmFeltNote(392.00, 2.2, 0.065, 0.14, musicBusGain);
        playWarmFeltNote(493.88, 2.4, 0.065, 0.24, musicBusGain);
        scheduleNextCozyChord();
    } else if (musicSchedulerTimer) {
        clearTimeout(musicSchedulerTimer);
        musicSchedulerTimer = null;
    }
    updateAudioButtons();
    if (typeof window.saveExpeditionToLocal === 'function') window.saveExpeditionToLocal();
}

function toggleSound() {
    window.soundEnabled = !window.soundEnabled;
    ensureAudioContext();
    if (audioCtx && sfxBusGain) {
        sfxBusGain.gain.setTargetAtTime(window.soundEnabled ? 0.88 : 0.0001, audioCtx.currentTime, 0.08);
    }
    updateAudioButtons();
    if (window.soundEnabled) playSfx('click');
    if (typeof window.saveExpeditionToLocal === 'function') window.saveExpeditionToLocal();
}

function setMasterVolume(val) {
    window.masterVolume = Math.max(0, Math.min(1, Number(val) / 100));
    if (audioCtx && masterGain) {
        masterGain.gain.setTargetAtTime(Math.max(0.0001, window.masterVolume), audioCtx.currentTime, 0.05);
    }
    updateAudioButtons();
    if (typeof window.saveExpeditionToLocal === 'function') window.saveExpeditionToLocal();
}

window.ensureAudioContext = ensureAudioContext;
window.setAudioBiome = setAudioBiome;
window.playSfx = playSfx;
window.duckMusicForReading = duckMusicForReading;
window.updateAudioButtons = updateAudioButtons;
window.syncAudioUI = updateAudioButtons;
window.toggleNatureAmbience = toggleNatureAmbience;
window.toggleMusic = toggleMusic;
window.toggleSound = toggleSound;
window.setMasterVolume = setMasterVolume;