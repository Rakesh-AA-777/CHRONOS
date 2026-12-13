(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = 'chronos.preferences.v1';
  const JOURNAL_KEY = 'chronos.journal.v1';
  const SESSION_KEY = 'chronos.focus.sessions.v1';
  const defaults = { showSeconds: true, dimScene: false, reduceMotion: false, scene: 'lake', sound: 'rain', volume: 35 };
  let preferences = { ...defaults };
  try { preferences = { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; } catch { /* Use defaults when storage is unavailable. */ }
  const savePreferences = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences)); } catch { showToast('Browser storage is unavailable.'); } };

  const clock = $('#clock');
  const seconds = $('.seconds', clock);
  const dateLine = $('#dateLine');
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
  const timezoneLabel = $('#timezoneLabel');
  const timeZoneShort = timezone.split('/').pop()?.replaceAll('_', ' ') || 'LOCAL';
  timezoneLabel.textContent = timeZoneShort.toUpperCase();
  $('#settingsTimezone').textContent = timezone;

  function updateClock() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(now);
    const part = type => parts.find(item => item.type === type)?.value || '00';
    clock.firstChild.textContent = `${part('hour')}:${part('minute')}`;
    seconds.textContent = `:${part('second')}`;
    seconds.hidden = !preferences.showSeconds;
    dateLine.textContent = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(now).replace(',', '').toUpperCase();
    clock.setAttribute('aria-label', `Current local time ${part('hour')}:${part('minute')}:${part('second')}`);
  }
  updateClock();
  setInterval(updateClock, 250);

  let toastTimer;
  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  const panelIds = ['soundPanel', 'scenePanel', 'focusPanel', 'musicPanel', 'journalPanel', 'settingsPanel'];
  function closePanels() { panelIds.forEach(id => { $(`#${id}`).hidden = true; }); }
  function openPanel(id) {
    const panel = $(`#${id}`);
    const wasOpen = !panel.hidden;
    closePanels();
    panel.hidden = wasOpen;
  }
  $('#soundButton').addEventListener('click', () => openPanel('soundPanel'));
  $('#sceneButton').addEventListener('click', () => openPanel('scenePanel'));
  $('#musicButton').addEventListener('click', () => openPanel('musicPanel'));
  $('#settingsButton').addEventListener('click', () => openPanel('settingsPanel'));
  $$('[data-close]').forEach(button => button.addEventListener('click', () => { $(`#${button.dataset.close}`).hidden = true; }));
  document.addEventListener('pointerdown', event => {
    if (event.target.closest('.panel, .dock, #settingsButton')) return;
    closePanels();
  });

  const sceneNames = { lake: 'MIDNIGHT LAKE', cosmos: 'QUIET UNIVERSE', dusk: 'LAST LIGHT', rain: 'RAIN WINDOW', aurora: 'AURORA FIELD', forest: 'FOREST MIST' };
  function setScene(scene) {
    if (!sceneNames[scene]) return;
    preferences.scene = scene;
    $$('.scene').forEach(element => element.classList.toggle('active', element.dataset.scene === scene));
    $$('[data-scene-choice]').forEach(button => button.classList.toggle('selected', button.dataset.sceneChoice === scene));
    $('#sceneTitle').textContent = sceneNames[scene];
    savePreferences();
  }
  $$('[data-scene-choice]').forEach(button => button.addEventListener('click', () => { setScene(button.dataset.sceneChoice); showToast(`${sceneNames[button.dataset.sceneChoice]} selected`); }));

  // Focus timer: monotonic deadlines prevent interval drift when the tab sleeps.
  const focusStrip = $('.focus-strip');
  const focusTime = $('#focusTime');
  const focusState = $('#focusState');
  const focusProgress = $('#focusProgress');
  const focusToggle = $('#focusToggle');
  let focusDuration = 25 * 60;
  let remaining = focusDuration;
  let deadline = 0;
  let running = false;
  let timerInterval;
  let sessionHistory = [];
  try { sessionHistory = JSON.parse(localStorage.getItem(SESSION_KEY) || '[]'); if (!Array.isArray(sessionHistory)) sessionHistory = []; } catch { sessionHistory = []; }
  const formatTime = value => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
  function renderTimer() {
    remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    focusTime.textContent = formatTime(remaining);
    focusProgress.style.width = `${Math.min(100, ((focusDuration - remaining) / focusDuration) * 100)}%`;
    if (remaining <= 0 && running) finishTimer();
  }
  function startTimer() {
    if (running) return;
    if (remaining <= 0) remaining = focusDuration;
    running = true;
    deadline = Date.now() + remaining * 1000;
    focusStrip.classList.add('running');
    focusState.textContent = 'You are in a focus session';
    focusToggle.setAttribute('aria-label', 'Pause focus timer');
    clearInterval(timerInterval);
    timerInterval = setInterval(renderTimer, 200);
    renderTimer();
  }
  function pauseTimer() {
    if (!running) return;
    renderTimer();
    running = false;
    clearInterval(timerInterval);
    focusStrip.classList.remove('running');
    focusState.textContent = 'Paused — take your time';
    focusToggle.setAttribute('aria-label', 'Resume focus timer');
  }
  function resetTimer() {
    running = false;
    clearInterval(timerInterval);
    remaining = focusDuration;
    focusStrip.classList.remove('running');
    focusState.textContent = 'Ready when you are';
    focusToggle.setAttribute('aria-label', 'Start focus timer');
    renderStaticTimer();
  }
  function renderStaticTimer() { focusTime.textContent = formatTime(remaining); focusProgress.style.width = `${(focusDuration - remaining) / focusDuration * 100}%`; }
  function finishTimer() {
    running = false;
    clearInterval(timerInterval);
    remaining = 0;
    renderStaticTimer();
    focusStrip.classList.remove('running');
    focusState.textContent = 'Session complete';
    focusToggle.setAttribute('aria-label', 'Start focus timer');
    recordFocusSession();
    $('#timerFinish').hidden = false;
    try { navigator.vibrate?.([100, 80, 100]); } catch { /* Vibration is optional. */ }
  }
  focusToggle.addEventListener('click', () => running ? pauseTimer() : startTimer());
  $('#focusReset').addEventListener('click', resetTimer);
  function selectFocusDuration(minutes) {
    const value = Math.round(Number(minutes));
    if (!Number.isFinite(value) || value < 5 || value > 180) { showToast('Choose a duration between 5 and 180 minutes.'); return false; }
    focusDuration = value * 60;
    $('#focusPreset').textContent = value + ' MIN';
    $('#focusCustomMinutes').value = String(value);
    $$('[data-focus-minutes]').forEach(button => button.classList.toggle('active', Number(button.dataset.focusMinutes) === value));
    resetTimer();
    return true;
  }
  $('#focusPreset').addEventListener('click', () => openPanel('focusPanel'));
  $$('[data-focus-minutes]').forEach(button => button.addEventListener('click', () => {
    selectFocusDuration(button.dataset.focusMinutes);
    showToast(button.dataset.focusMinutes + '-minute focus selected.');
  }));
  $('#applyCustomFocus').addEventListener('click', () => {
    if (selectFocusDuration($('#focusCustomMinutes').value)) showToast('Custom focus duration saved.');
  });
  function toggleFocusMode(force) {
    const appRoot = $('.app');
    const enabled = typeof force === 'boolean' ? force : !appRoot.classList.contains('focus-mode');
    appRoot.classList.toggle('focus-mode', enabled);
    $('#focusModeButton').setAttribute('aria-pressed', String(enabled));
    $('#focusModeButton').textContent = enabled ? 'EXIT' : 'DEEP';
    if (enabled) closePanels();
  }
  $('#focusModeButton').addEventListener('click', () => toggleFocusMode());
  $('#startDeepFocus').addEventListener('click', () => { closePanels(); toggleFocusMode(true); if (!running) startTimer(); });
  $('#finishClose').addEventListener('click', () => { $('#timerFinish').hidden = true; resetTimer(); });

  function localDayKey(date = new Date()) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function renderFocusStats() {
    const today = sessionHistory.filter(session => session.day === localDayKey());
    $('#focusSessionCount').textContent = String(today.length);
    $('#focusMinutesToday').textContent = String(today.reduce((sum, session) => sum + Number(session.minutes || 0), 0));
  }
  function recordFocusSession() {
    sessionHistory.push({ id: Date.now(), day: localDayKey(), completedAt: new Date().toISOString(), minutes: Math.round(focusDuration / 60) });
    if (sessionHistory.length > 500) sessionHistory = sessionHistory.slice(-500);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(sessionHistory)); } catch { showToast('Focus stats could not be saved in this browser.'); }
    renderFocusStats();
  }
  renderFocusStats();

  // Fullscreen works in modern Chrome and gracefully falls back to a hint.
  const fullscreenButton = $('#fullscreenButton');
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch { showToast('Fullscreen is not available in this browser.'); }
  }
  fullscreenButton.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement);
    fullscreenButton.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
    fullscreenButton.title = active ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
  });

  // Browser-native audio synthesis: no remote tracks, downloads, or subscriptions.
  let audioContext = null;
  let masterGain = null;
  let soundNodes = [];
  let soundEnabled = false;
  let noiseBuffer = null;
  function getAudioContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) throw new Error('Web Audio is not supported in this browser.');
    if (!audioContext) {
      audioContext = new AudioCtor();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(audioContext.destination);
      const bufferSize = audioContext.sampleRate * 3;
      noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.025 * white) / 1.025;
        data[i] = last * 3.2;
      }
    }
    return audioContext;
  }
  function clearSoundNodes() {
    soundNodes.forEach(node => { try { node.stop?.(); } catch { /* Already stopped. */ } try { node.disconnect?.(); } catch { /* Ignore disconnected nodes. */ } });
    soundNodes = [];
  }
  function connectNode(node) { node.connect(masterGain); soundNodes.push(node); return node; }
  function makeNoise({ filterType = 'lowpass', frequency = 900, q = 0.4, gain = 0.6, pulseRate = 0 } = {}) {
    const ctx = getAudioContext();
    const source = ctx.createBufferSource(); source.buffer = noiseBuffer; source.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = filterType; filter.frequency.value = frequency; filter.Q.value = q;
    const volume = ctx.createGain(); volume.gain.value = gain;
    source.connect(filter); filter.connect(volume); volume.connect(masterGain); source.start();
    soundNodes.push(source, filter, volume);
    if (pulseRate > 0) {
      const lfo = ctx.createOscillator(); const depth = ctx.createGain();
      lfo.frequency.value = pulseRate; depth.gain.value = gain * .28;
      lfo.connect(depth); depth.connect(volume.gain); lfo.start();
      soundNodes.push(lfo, depth);
    }
  }
  function makeTone(frequency, gain, type = 'sine', detune = 0) {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator(); const volume = ctx.createGain();
    oscillator.type = type; oscillator.frequency.value = frequency; oscillator.detune.value = detune;
    volume.gain.value = gain; oscillator.connect(volume); volume.connect(masterGain); oscillator.start();
    soundNodes.push(oscillator, volume);
  }
  function buildSoundscape(preset) {
    clearSoundNodes();
    if (preset === 'rain') {
      makeNoise({ filterType: 'lowpass', frequency: 850, q: .35, gain: .85 });
      makeNoise({ filterType: 'highpass', frequency: 1700, q: .25, gain: .16 });
      makeTone(74, .035, 'sine');
    } else if (preset === 'wind') {
      makeNoise({ filterType: 'lowpass', frequency: 380, q: .8, gain: .9 });
      makeNoise({ filterType: 'bandpass', frequency: 620, q: .45, gain: .14 });
      makeTone(55, .025, 'sine');
    } else if (preset === 'ocean') {
      makeNoise({ filterType: 'lowpass', frequency: 430, q: .55, gain: .56, pulseRate: .075 });
      makeNoise({ filterType: 'bandpass', frequency: 920, q: .7, gain: .12, pulseRate: .075 });
      makeTone(58, .02, 'sine');
    } else if (preset === 'fire') {
      makeNoise({ filterType: 'lowpass', frequency: 1150, q: .75, gain: .36 });
      makeNoise({ filterType: 'highpass', frequency: 1500, q: .5, gain: .07 });
      makeTone(47, .018, 'sine');
    } else {
      makeNoise({ filterType: 'lowpass', frequency: 210, q: .6, gain: .18 });
      makeTone(110, .05, 'sine'); makeTone(164.81, .025, 'sine', -5); makeTone(220, .016, 'sine', 4);
    }
  }
  function updateSoundGain() {
    if (!masterGain || !audioContext) return;
    const target = soundEnabled ? (Number(preferences.volume) / 100) * .22 : 0;
    masterGain.gain.setTargetAtTime(target, audioContext.currentTime, .35);
  }
  async function setSoundEnabled(enabled) {
    soundEnabled = enabled;
    if (enabled) {
      try { const ctx = getAudioContext(); if (ctx.state === 'suspended') await ctx.resume(); buildSoundscape(preferences.sound); }
      catch (error) { soundEnabled = false; showToast(error.message || 'Audio could not start.'); }
    }
    updateSoundGain();
    $('#soundToggle').setAttribute('aria-checked', String(soundEnabled));
    $('#soundButton').classList.toggle('sound-on', soundEnabled);
    const soundLabels = { rain: 'RAIN ROOM', wind: 'NIGHT AIR', space: 'DEEP SPACE', ocean: 'OCEAN SWELL', fire: 'EMBER ROOM' };
    $('#soundTitle').textContent = soundEnabled ? (soundLabels[preferences.sound] || 'AMBIENCE') : 'SOUND OFF';
    $('#soundIndicator').style.opacity = soundEnabled ? '1' : '0';
  }
  $('#soundToggle').addEventListener('click', () => setSoundEnabled(!soundEnabled));
  $('#soundButton').addEventListener('dblclick', () => setSoundEnabled(!soundEnabled));
  $$('[data-sound]').forEach(button => button.addEventListener('click', () => {
    preferences.sound = button.dataset.sound;
    $$('[data-sound]').forEach(item => item.classList.toggle('active', item === button));
    if (soundEnabled) { buildSoundscape(preferences.sound); updateSoundGain(); }
    $('#soundTitle').textContent = soundEnabled ? button.querySelector('b').textContent.toUpperCase() : 'SOUND OFF';
    savePreferences();
  }));
  $('#ambienceVolume').addEventListener('input', event => {
    preferences.volume = Number(event.target.value);
    $('#ambienceValue').textContent = `${preferences.volume}%`;
    updateSoundGain(); savePreferences();
  });

  // User-owned audio file playback is local to this tab; nothing is uploaded.
  const userAudio = $('#userAudio');
  let audioObjectUrl = null;
  $('#audioFile').addEventListener('change', event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
    audioObjectUrl = URL.createObjectURL(file);
    userAudio.src = audioObjectUrl;
    $('#audioName').textContent = file.name;
    $('#customPlayer').hidden = false;
    userAudio.play().then(() => { $('#audioToggle').textContent = 'Pause'; }).catch(() => showToast('Press play to start your audio.'));
  });
  $('#audioToggle').addEventListener('click', async () => {
    if (userAudio.paused) { try { await userAudio.play(); $('#audioToggle').textContent = 'Pause'; } catch { showToast('This audio file could not be played.'); } }
    else { userAudio.pause(); $('#audioToggle').textContent = 'Play'; }
  });
  $('#audioStop').addEventListener('click', () => { userAudio.pause(); userAudio.currentTime = 0; $('#audioToggle').textContent = 'Play'; });
  window.addEventListener('beforeunload', () => { if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl); });

  // A quiet, browser-local time capsule. Entries never leave this device.
  let journalEntries = [];
  try { journalEntries = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]'); if (!Array.isArray(journalEntries)) journalEntries = []; } catch { journalEntries = []; }
  const journalText = $('#journalText');
  function saveJournalStorage() {
    try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(journalEntries)); }
    catch { showToast('Journal storage is full or unavailable. Export your entries to keep a copy.'); }
  }
  function renderJournalEntries() {
    const host = $('#journalEntries');
    host.replaceChildren();
    $('#journalEntryCount').textContent = journalEntries.length + ' saved';
    if (!journalEntries.length) {
      const empty = document.createElement('p'); empty.className = 'journal-empty';
      empty.textContent = 'Your saved moments will live here.'; host.append(empty); return;
    }
    journalEntries.slice().sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 12).forEach(entry => {
      const article = document.createElement('article'); article.className = 'journal-entry';
      const time = document.createElement('time');
      const date = new Date(entry.createdAt);
      time.textContent = Number.isNaN(date.getTime()) ? 'SAVED MOMENT' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
      const body = document.createElement('p'); body.textContent = String(entry.body || '');
      const remove = document.createElement('button'); remove.className = 'journal-delete'; remove.type = 'button'; remove.textContent = '×';
      remove.setAttribute('aria-label', 'Delete saved moment'); remove.title = 'Delete this moment';
      remove.addEventListener('click', () => {
        if (!window.confirm('Delete this saved moment?')) return;
        journalEntries = journalEntries.filter(item => item.id !== entry.id);
        saveJournalStorage(); renderJournalEntries(); showToast('Moment deleted.');
      });
      article.append(time, body, remove); host.append(article);
    });
  }
  $('#journalToday').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toUpperCase();
  journalText.addEventListener('input', () => { $('#journalCharCount').textContent = String(journalText.value.length); });
  $('#journalSave').addEventListener('click', () => {
    const body = journalText.value.trim();
    if (!body) { showToast('Write a thought before saving it.'); journalText.focus(); return; }
    journalEntries.push({ id: Date.now(), createdAt: new Date().toISOString(), body });
    if (journalEntries.length > 500) journalEntries = journalEntries.slice(-500);
    saveJournalStorage(); journalText.value = ''; $('#journalCharCount').textContent = '0';
    renderJournalEntries(); showToast('Saved to your time capsule.');
  });
  $('#journalExport').addEventListener('click', () => {
    if (!journalEntries.length) { showToast('Your time capsule is empty.'); return; }
    const payload = JSON.stringify({ app: 'CHRONOS', exportedAt: new Date().toISOString(), entries: journalEntries }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'chronos-time-capsule-' + localDayKey() + '.json';
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Your time capsule has been exported.');
  });
  $('#journalButton').addEventListener('click', () => openPanel('journalPanel'));
  renderJournalEntries();

  // Preferences panel.
  const showSeconds = $('#showSeconds'); const dimScene = $('#dimScene'); const reduceMotion = $('#reduceMotion');
  function applyPreferences() {
    showSeconds.checked = preferences.showSeconds;
    dimScene.checked = preferences.dimScene;
    reduceMotion.checked = preferences.reduceMotion;
    document.querySelector('.app').classList.toggle('dimmed', preferences.dimScene);
    document.documentElement.classList.toggle('reduce-motion', preferences.reduceMotion);
    seconds.hidden = !preferences.showSeconds;
    setScene(preferences.scene);
    $('#ambienceVolume').value = preferences.volume;
    $('#ambienceValue').textContent = `${preferences.volume}%`;
    $$('[data-sound]').forEach(button => button.classList.toggle('active', button.dataset.sound === preferences.sound));
  }
  showSeconds.addEventListener('change', () => { preferences.showSeconds = showSeconds.checked; updateClock(); savePreferences(); });
  dimScene.addEventListener('change', () => { preferences.dimScene = dimScene.checked; applyPreferences(); savePreferences(); });
  reduceMotion.addEventListener('change', () => { preferences.reduceMotion = reduceMotion.checked; applyPreferences(); savePreferences(); });
  $('#resetSettings').addEventListener('click', () => { preferences = { ...defaults }; applyPreferences(); resetTimer(); setSoundEnabled(false); savePreferences(); showToast('Preferences restored.'); });
  if (!sceneNames[preferences.scene]) preferences.scene = defaults.scene;
  if (!['rain', 'wind', 'space', 'ocean', 'fire'].includes(preferences.sound)) preferences.sound = defaults.sound;
  applyPreferences();

  // Compact keyboard controls are intentionally inactive while typing or selecting files.
  document.addEventListener('keydown', event => {
    const target = event.target;
    if (target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) return;
    if (event.key.toLowerCase() === 'f' && !event.repeat) { event.preventDefault(); toggleFullscreen(); }
    if (event.key.toLowerCase() === 's' && !event.repeat) openPanel('settingsPanel');
    if (event.key.toLowerCase() === 'm' && !event.repeat) setSoundEnabled(!soundEnabled);
    if (event.key.toLowerCase() === 'd' && !event.repeat) toggleFocusMode();
    if (event.code === 'Space' && !event.repeat && !$('#timerFinish').hidden) return;
    if (event.code === 'Space' && !event.repeat && !event.ctrlKey && !event.metaKey) { event.preventDefault(); running ? pauseTimer() : startTimer(); }
    if (event.key === 'Escape') closePanels();
  });

  // Make the experience installable in Chrome when served over HTTPS or localhost.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { /* Offline caching is an enhancement, not a dependency. */ }));
  }
})();
