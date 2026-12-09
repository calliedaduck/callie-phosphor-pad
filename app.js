(() => {
  'use strict';

  const STORAGE_KEYS = {
    text: 'callie-phosphor-pad:v1:text',
    phosphor: 'callie-phosphor-pad:v1:phosphor',
    scanlines: 'callie-phosphor-pad:v1:scanlines',
    click: 'callie-phosphor-pad:v1:click'
  };

  const padInput = document.getElementById('pad-input');
  const saveStatus = document.getElementById('save-status');
  const charCount = document.getElementById('char-count');
  const lineCount = document.getElementById('line-count');

  const btnPhosphor = document.getElementById('btn-phosphor');
  const btnScanlines = document.getElementById('btn-scanlines');
  const btnClick = document.getElementById('btn-click');
  const btnExport = document.getElementById('btn-export');
  const btnClear = document.getElementById('btn-clear');

  const state = {
    phosphor: 'amber',
    scanlines: true,
    click: true
  };

  let audioCtx = null;
  let noiseBuffer = null;
  let saveTimer = null;
  let statusResetTimer = null;

  function readStorage(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function ensureAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (!noiseBuffer) {
      const length = Math.floor(audioCtx.sampleRate * 0.03);
      noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
      }
    }
    return audioCtx;
  }

  function playKeyClick(kind = 'char') {
    if (!state.click) return;
    const ctx = ensureAudioContext();
    if (!ctx || !noiseBuffer) return;

    const now = ctx.currentTime;
    const jitter = (Math.random() - 0.5) * 0.08;

    // Crisp switch transient (filtered noise burst)
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    let centerFreq = 2400;
    let gainLevel = 0.085;

    if (kind === 'space') {
      centerFreq = 1650;
      gainLevel = 0.1;
    } else if (kind === 'enter') {
      centerFreq = 1400;
      gainLevel = 0.115;
    } else if (kind === 'backspace') {
      centerFreq = 1950;
      gainLevel = 0.075;
    } else if (kind === 'switch') {
      centerFreq = 2800;
      gainLevel = 0.09;
    }

    filter.frequency.setValueAtTime(centerFreq * (1 + jitter), now);
    filter.Q.setValueAtTime(1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(gainLevel, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.025);

    // Subtle housing thud
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    const basePitch = kind === 'enter' ? 125 : kind === 'space' ? 145 : 185;
    osc.frequency.setValueAtTime(basePitch * (1 + jitter), now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.02);

    oscGain.gain.setValueAtTime(0.045, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  function setStatus(message, temporary = false) {
    saveStatus.textContent = message;
    if (statusResetTimer) { 
      window.clearTimeout(statusResetTimer);
      statusResetTimer = null;
    }
    if (temporary) {
      statusResetTimer = window.setTimeout(() => {
        saveStatus.textContent = 'LOCAL READY';
      }, 1800);
    }
  }

  function updateCounters() {
    const text = padInput.value;
    const chars = text.length;
    const lines = text.length === 0 ? 1 : text.split('\n').length;
    charCount.textContent = `${chars} ${chars === 1 ? 'char' : 'chars'}`;
    lineCount.textContent = `${lines} ${lines === 1 ? 'line' : 'lines'}`;
  }

  function applyPhosphor(mode) {
    state.phosphor = mode === 'green' ? 'green' : 'amber';
    document.body.setAttribute('data-phosphor', state.phosphor);
    const label = btnPhosphor.querySelector('[data-label]');
    if (label) {
      label.textContent = state.phosphor === 'green' ? 'Green' : 'Amber';
    }
    btnPhosphor.setAttribute('aria-pressed', String(state.phosphor === 'green'));
  }

  function applyScanlines(enabled) {
    state.scanlines = Boolean(enabled);
    document.body.setAttribute('data-scanlines', state.scanlines ? 'on' : 'off');
    const label = btnScanlines.querySelector('[data-label]');
    if (label) {
      label.textContent = state.scanlines ? 'On' : 'Off';
    }
    btnScanlines.setAttribute('aria-pressed', String(state.scanlines));
  }

  function applyClick(enabled) {
    state.click = Boolean(enabled);
    const label = btnClick.querySelector('[data-label]');
    if (label) {
      label.textContent = state.click ? 'On' : 'Off';
    }
    btnClick.setAttribute('aria-pressed', String(state.click));
  }

  function scheduleSave() {
    setStatus('SAVING...');
    if (saveTimer) {
      window.clearTimeout(saveTimer);
    }
    saveTimer = window.setTimeout(() => {
      const ok = writeStorage(STORAGE_KEYS.text, padInput.value);
      setStatus(ok ? 'SAVED' : 'STORAGE FULL', true);
    }, 220);
  }

  function exportPlainText() {
    const content = padInput.value;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `phosphor-pad-${dateStamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatus('EXPORTED .TXT', true);
  }

  function clearPad() {
    if (padInput.value.length === 0) {
      setStatus('ALREADY EMPTY', true);
      padInput.focus();
      return;
    }
    const confirmed = window.confirm('Clear all text from the pad? This cannot be undone.');
    if (!confirmed) {
      padInput.focus();
      return;
    }
    padInput.value = '';
    writeStorage(STORAGE_KEYS.text, '');
    updateCounters();
    setStatus('CLEARED', true);
    padInput.focus();
  }

  function handleKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      exportPlainText();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      applyClick(!state.click);
      writeStorage(STORAGE_KEYS.click, String(state.click));
      if (state.click) playKeyClick('switch');
      setStatus(state.click ? 'CLICK ON' : 'CLICK OFF', true);
      return;
    }

    const ignoredKeys = new Set([
      'Shift',
      'Control',
      'Alt',
      'Meta',
      'CapsLock',
      'Tab',
      'Escape'
    ]);
    if (ignoredKeys.has(event.key) || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    if (event.key === ' ') {
      playKeyClick('space');
    } else if (event.key === 'Enter') {
      playKeyClick('enter');
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      playKeyClick('backspace');
    } else {
      playKeyClick('char');
    }
  }

  function init() {
    const savedText = readStorage(STORAGE_KEYS.text, '');
    const savedPhosphor = readStorage(STORAGE_KEYS.phosphor, 'amber');
    const savedScanlines = readStorage(STORAGE_KEYS.scanlines, 'true') !== 'false';
    const savedClick = readStorage(STORAGE_KEYS.click, 'true') !== 'false';

    padInput.value = savedText;
    applyPhosphor(savedPhosphor);
    applyScanlines(savedScanlines);
    applyClick(savedClick);
    updateCounters();

    padInput.addEventListener('input', () => {
      updateCounters();
      scheduleSave();
    });
    padInput.addEventListener('keydown', handleKeyDown);

    btnPhosphor.addEventListener('click', () => {
      const next = state.phosphor === 'amber' ? 'green' : 'amber';
      applyPhosphor(next);
      writeStorage(STORAGE_KEYS.phosphor, next);
      playKeyClick('switch');
      setStatus(next === 'green' ? 'GREEN PHOSPHOR' : 'AMBER PHOSPHOR', true);
    });

    btnScanlines.addEventListener('click', () => {
      const next = !state.scanlines;
      applyScanlines(next);
      writeStorage(STORAGE_KEYS.scanlines, String(next));
      playKeyClick('switch');
      setStatus(next ? 'SCANLINES ON' : 'SCANLINES OFF', true);
    });

    btnClick.addEventListener('click', () => {
      const next = !state.click;
      applyClick(next);
      writeStorage(STORAGE_KEYS.click, String(next));
      if (next) playKeyClick('switch');
      setStatus(next ? 'CLICK ON' : 'CLICK OFF', true);
    });

    btnExport.addEventListener('click', () => {
      playKeyClick('switch');
      exportPlainText();
    });

    btnClear.addEventListener('click', () => {
      playKeyClick('switch');
      clearPad();
    });
  }

  init();
})();
