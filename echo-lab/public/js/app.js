import { EchoPlayer, PlayerState } from './player.js';
import { ApiError, fetchTranscript } from './api.js';
import { createVoiceRecorder, isRecordingSupported } from './recorder.js';
import { playCue, unlockAudio } from './audio.js';
import * as store from './storage.js';
import {
  formatClock,
  formatDuration,
  formatPrecise,
  icon,
  escapeHtml,
  liveStatus,
  renderHistory,
  renderLiveAttempt,
  renderLiveReference,
  renderContributionGrid,
  renderDiscover,
  renderPovDone,
  renderPovLibrary,
  renderPovQuestion,
  renderPovRewrite,
  renderPovStory,
  renderPanel as renderPanelHtml,
  renderReadyCard,
  renderReadySkeleton,
  renderRecent,
  renderResumeCard,
  renderSavedClips,
  renderSavedVideos,
} from './ui.js';
import { findCutTargetMs, referenceForSegment, resolveStartMs } from '/shared/segments.mjs';
import { scoreAttempt } from '/shared/scoring.mjs';
import { buildShadowLines, expectedReferenceWords, lineIndexAt } from '/shared/liveShadowing.mjs';
import { buildCloze } from '/shared/cloze.mjs';
import { joinTokens } from '/shared/text.mjs';
import { analyzeRhythm } from '/shared/rhythm.mjs';
import { addMiss, dueEntries, notebookSummary, reviewEntry } from '/shared/notebook.mjs';
import {
  buildRoleplayPrompt,
  cleanText,
  normalizeCoachFeedback,
  roleplayLocalFeedback,
} from '/shared/roleplay.mjs';
import { addPractice, emptyStats, summarizeStats } from '/shared/stats.mjs';
import {
  contentSearchUrl,
  emptyProfile,
  hasProfileData,
  localSuggestions,
  normalizeProfile,
  normalizeSuggestions,
  profileFocus,
  profileSummary,
  profileWords,
  recordCoachFocus,
  recordRoleplayTurn,
  recordSegmentScore,
  recordWordMiss,
} from '/shared/profile.mjs';
import {
  addWords,
  createCard,
  createDeck,
  deckSummary,
  dueCards,
  dueLabel,
  emptyAnki,
  isDue,
  logReview,
  migrateNotebook,
  previewIntervals,
  rateCard,
  RATING_LABELS,
  reviewStats,
  searchCards,
} from '/shared/anki.mjs';
import { prefetchSpeech, speak, stopSpeech } from './speech.js';
import {
  POV_STORIES,
  POV_VERSION_META,
  getPovStory,
  markPovRewrite,
  normalizePovProgress,
  povQuestionsDone,
  povRewriteBest,
  povRewriteTarget,
  povStoryDone,
  povSummary,
  povVersionDone,
  povVersionKeys,
  povVersionMeta,
  recordPovQuestions,
  splitForSpeech,
  splitSentences,
} from '/shared/pov.mjs';
import { createLiveRecognizer, installLiveSpeechLanguage, isLiveSpeechSupported, probeLiveSpeech } from './liveSpeech.js';
import { enhanceAllSelects, initCustomSelects, refreshCustomSelects, syncCustomSelect } from './customSelect.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const DEFAULT_SETTINGS = {
  intervalSec: 12,
  mode: 'dictation',
  snap: true,
  sound: true,
  speed: 1,
  volume: 100,
};

const SPEEDS = [1, 0.85, 0.75, 0.6, 0.5];
const MODES = ['dictation', 'cloze', 'shadowing', 'roleplay'];
const MODE_COLORS = {
  dictation: 'tag-yellow',
  cloze: 'tag-blue',
  shadowing: 'tag-orange',
  roleplay: 'tag-navy',
};

function modeTagClass(mode = state.settings.mode) {
  return MODE_COLORS[normalizeMode(mode)] || 'tag-yellow';
}

function normalizeMode(value) {
  return MODES.includes(value) ? value : 'dictation';
}

function normalizeSettings(raw) {
  const settings = { ...DEFAULT_SETTINGS, ...(raw || {}) };
  settings.intervalSec = clamp(Number(settings.intervalSec) || DEFAULT_SETTINGS.intervalSec, 4, 60);
  settings.mode = normalizeMode(settings.mode);
  settings.snap = settings.snap !== false;
  settings.sound = settings.sound !== false;
  const speed = Number(settings.speed);
  settings.speed = SPEEDS.includes(speed) ? speed : 1;
  settings.volume = clamp(Number(settings.volume ?? 100), 0, 100);
  return settings;
}

const state = {
  view: 'setup',
  transcript: null,
  sourceInput: '',
  trackKey: null,
  settings: normalizeSettings(store.loadSettings()),
  startInfo: null,
  phase: 'idle',
  pausedReason: 'manual',
  history: [],
  notebook: store.loadNotebook(),
  stats: store.loadStats() || emptyStats(),
  anki: store.loadAnki(),
  pendingWords: [],
  pendingWordKeys: new Set(),
  sessionStartedAt: null,
  sessionEndedAt: null,
  finishedEarly: false,
  finishDeckDone: false,
  finishDeckName: '',
  ankiTab: 'review',
  ankiDeckId: null,
  ankiQueue: [],
  ankiQueueTotal: 0,
  ankiCurrentId: null,
  ankiShowAnswer: false,
  ankiStarted: false,
  ankiSelected: new Set(),
  ankiDefLoading: new Set(),
  ankiDefTried: new Set(),
  ankiSearch: '',
  ankiEditId: null,
  ankiUndo: null,
  ankiLastMessage: '',
  countedSegments: new Set(),
  savedVideos: store.loadSavedVideos(),
  savedClips: store.loadClips(),
  clipReview: null,
  selectionTimer: null,
  voiceTry: {
    active: false,
    listening: false,
    open: false,
    delayMs: 800,
    text: '',
    result: null,
    withVideo: true,
    recognizer: null,
    timer: null,
  },
  finishFilter: 'review',
  finishLimit: 12,
  finishCompare: null,
  finishLineDeltas: {},
  finishRecorded: false,
  lineReview: null,
  lineReviewTimer: null,
  attemptPartial: false,
  notebookLines: new Set(),
  focusMode: false,
  loadMode: false,
  ankiReturnView: 'setup',
  saveWord: null,
  smart: { active: false, endsAt: 0, timer: null, redoForIndex: null },
  streak: 0,
  segment: {
    index: 0,
    startMs: 0,
    cutTargetMs: 0,
    cutMs: 0,
    reference: null,
    cloze: null,
    clozeAnswers: {},
  },
  answer: '',
  result: null,
  attempts: 0,
  endedVideo: false,
  autoSkip: 0,
  busy: false,
  player: null,  playerReady: false,
  playerError: null,
  tick: null,
  lastUiUpdate: 0,
  lastTime: -1,
  lastProgressAt: 0,
  stallNotified: false,
  cutting: false,
  selfPause: false,
  seekGuardUntil: 0,
  seekAt: 0,
  seekTargetMs: 0,
  replayActive: false,
  replayTargetMs: 0,
  recording: false,
  recorder: null,
  shadow: {
    blurred: false,
    hideScore: false,
    audioUrl: '',
    supported: isRecordingSupported(),
    live: {
      active: false,
      supported: isLiveSpeechSupported(),
      micOn: false,
      listening: false,
      paused: false,
      ending: false,
      error: '',
      lines: [],
      lineIndex: 0,
      delayMs: 800,
      lang: 'en-US',
      finalText: '',
      interimText: '',
      recognized: '',
      result: null,
      expectedCount: 0,
      lastAlignAt: 0,
      recognizer: null,
      restartTimer: null,
      endTimer: null,
      retryTimer: null,
      networkRetry: 0,
      processing: 'cloud',
      deviceStatus: 'unknown',
      deviceHint: false,
      rhythm: null,
      wordMarks: [],
      guided: { active: false, step: 0, playing: false, stopAtMs: 0 },
      holdLineIndex: null,
      lineRate: 1,
      micPermission: 'unknown',
      micManualOff: false,
      micStarting: false,
      permissionWarned: false,
    },
  },
  toastTimer: null,
  sessionCreatedAt: null,
  sessionStarting: false,
  lastVolume: 100,
  lastLoad: null,
  ai: { enabled: false, provider: '', model: '' },
  answerMode: 'type',
  profile: normalizeProfile(store.loadProfile()),
  discoverStatus: 'idle',
  discoverError: '',
  discoverReturnView: 'setup',
  pov: {
    mode: 'library',
    storyId: null,
    versionKey: 'present',
    showText: true,
    pauseSec: 5,
    questionIndex: 0,
    phase: 'idle',
    playing: false,
    pauseLeft: 0,
    rewriteTarget: 'past',
    rewriteAnswer: '',
    rewriteResult: null,
    rewriteShowModel: false,
    prefetchToken: 0,
    token: 0,
    timer: null,
    countTimer: null,
  },
  povProgress: store.loadPov(),
  roleplay: {
    prompt: null,
    fromMs: 0,
    reply: '',
    local: null,
    coach: null,
    status: 'idle',
    error: '',
    listening: false,
    replaying: false,
    replayUntil: 0,
  },
  roleplayRecognition: null,
};

// ---------------------------------------------------------------- utilities

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function modeLabel(mode = state.settings.mode) {
  if (mode === 'shadowing') return 'Shadowing';
  if (mode === 'cloze') return 'Lacunas';
  if (mode === 'roleplay') return 'Roleplay';
  return 'Ditado';
}

function setText(selector, value) {
  const element = $(selector);
  if (element) element.textContent = value;
}

const BAND_TEXT = {
  idle: 'Pronto para começar',
  playing: 'Ouvindo · pode escrever',
  answering: 'Sua vez · a referência está pronta',
  replaying: 'Repetindo o trecho',
  paused: 'Pausado',
  reviewing: 'Correção pronta',
  shadowing: 'Shadowing · ouça e repita',
  done: 'Sessão concluída',
  error: 'Algo deu errado',
};

function setExercisePhase(phase, text = '') {
  const exercise = $('#panel-content .exercise');
  if (!exercise) return;
  for (const name of [...exercise.classList]) {
    if (name.startsWith('is-')) exercise.classList.remove(name);
  }
  exercise.classList.add(`is-${phase}`);
  exercise.classList.remove('phase-change');
  void exercise.offsetWidth;
  exercise.classList.add('phase-change');
  const band = exercise.querySelector('.status-band');
  if (!band) return;
  band.dataset.phase = phase;
  const label = band.querySelector('.status-text');
  if (label) label.textContent = text || BAND_TEXT[phase] || label.textContent;
}

function showView(name) {
  state.view = name;
  $('#setup-view').hidden = name !== 'setup';
  $('#session-view').hidden = name !== 'session';
  const anki = $('#anki-view');
  if (anki) anki.hidden = name !== 'anki';
  const discover = $('#discover-view');
  if (discover) discover.hidden = name !== 'discover';
  const pov = $('#pov-view');
  if (pov) pov.hidden = name !== 'pov';
  if (name !== 'pov') stopPovAudio();
}

function ensureLoadMode() {
  showView('setup');
  state.loadMode = true;
  $('#setup-view')?.classList.add('is-load-mode');
  const head = $('#load-head');
  if (head) head.hidden = false;
}

function setLoadMode(active) {
  state.loadMode = Boolean(active);
  showView('setup');
  $('#setup-view')?.classList.toggle('is-load-mode', state.loadMode);
  const head = $('#load-head');
  if (head) head.hidden = !state.loadMode;
  if (!state.loadMode) {
    const form = $('#setup-form');
    const card = $('#ready-card');
    if (form) form.hidden = true;
    if (card) {
      card.hidden = true;
      card.innerHTML = '';
    }
  }
}

function openLoadView(mode = state.settings.mode, { reset = true } = {}) {
  state.settings.mode = normalizeMode(mode);
  persistSettings();
  syncSetupModeUi();
  if (reset) {
    state.transcript = null;
    state.startInfo = null;
    state.lastLoad = null;
    state.segment.reference = null;
    const card = $('#ready-card');
    if (card) {
      card.hidden = true;
      card.innerHTML = '';
    }
  }
  ensureLoadMode();
  const form = $('#setup-form');
  if (form) form.hidden = false;
  const modeInput = $(`input[name="mode"][value="${state.settings.mode}"]`);
  if (modeInput) modeInput.checked = true;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (reset) $('#video-url')?.focus();
}

function goHome() {
  setLoadMode(false);
  renderResumeBlock();
  renderRecentBlock();
  renderHome();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toast(message, tone = '') {
  const element = $('#toast');
  if (!element) return;
  element.textContent = message;
  element.className = `toast ${tone}`.trim();
  element.hidden = false;
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    element.hidden = true;
  }, 3400);
}

function showUrlError(message) {
  const element = $('#url-error');
  if (!element) {
    toast(message, 'warn');
    return;
  }
  element.textContent = message;
  element.hidden = false;
  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function clearUrlError() {
  const element = $('#url-error');
  if (element) {
    element.hidden = true;
    element.textContent = '';
  }
}

function parseClockInput(text) {
  const value = String(text || '').trim();
  if (!value) return null;
  const normalize = (part) => Number(String(part).replace(',', '.'));
  if (/^\d+(?:[.,]\d+)?$/.test(value)) {
    return Math.max(0, Math.round(normalize(value) * 1000));
  }
  const parts = value.split(':');
  if (parts.length < 2 || parts.length > 3) return null;
  const numbers = parts.map(normalize);
  if (numbers.some((number) => !Number.isFinite(number) || number < 0)) return null;
  let seconds;
  if (parts.length === 2) {
    const [minutes, secs] = numbers;
    if (secs >= 60) return null;
    seconds = minutes * 60 + secs;
  } else {
    const [hours, minutes, secs] = numbers;
    if (minutes >= 60 || secs >= 60) return null;
    seconds = hours * 3600 + minutes * 60 + secs;
  }
  return Math.round(seconds * 1000);
}

function averageAccuracy() {
  if (!state.history.length) return null;
  const totals = state.history.reduce(
    (accumulator, item) => {
      accumulator.correct += Number(item.result?.correct) || 0;
      accumulator.total += Number(item.result?.total) || 0;
      return accumulator;
    },
    { correct: 0, total: 0 },
  );
  return totals.total ? Math.round((totals.correct / totals.total) * 1000) / 10 : null;
}

function currentTrackLabel() {
  const track = state.transcript?.selectedTrack;
  if (!track) return 'legenda';
  return `${track.name || track.languageCode}${track.kind === 'asr' ? ' (auto)' : ''}`;
}

// ------------------------------------------------------------- form / setup

function syncIntervalUi(value = state.settings.intervalSec) {
  const interval = clamp(Number(value) || DEFAULT_SETTINGS.intervalSec, 4, 60);
  state.settings.intervalSec = interval;
  const range = $('#interval');
  if (range) {
    range.value = String(interval);
    const percent = ((interval - 4) / (60 - 4)) * 100;
    range.style.setProperty('--fill', `${percent}%`);
  }
  setText('#interval-output', `${interval} s`);
  setText('#interval-inline', String(interval));
  const settingsRange = $('#settings-interval');
  if (settingsRange) {
    settingsRange.value = String(interval);
    const percent = ((interval - 4) / (60 - 4)) * 100;
    settingsRange.style.setProperty('--fill', `${percent}%`);
  }
  setText('#settings-interval-out', `${interval} s`);
}

function syncSpeedUi() {
  const select = $('#speed-select');
  if (select) select.value = String(state.settings.speed);
  syncCustomSelect(select);
}

function syncVolumeUi() {
  const range = $('#volume-range');
  const value = $('#volume-value');
  const volume = clamp(Number(state.settings.volume ?? 100), 0, 100);
  if (range) {
    range.value = String(volume);
    range.style.setProperty('--fill', `${volume}%`);
  }
  if (value) value.textContent = `${Math.round(volume)}%`;
  const mute = $('#mute-btn');
  if (mute && state.playerReady) {
    mute.classList.toggle('is-muted', Boolean(state.player?.isMuted()) || volume === 0);
  }
}

function applySettingsToForm() {
  syncIntervalUi(state.settings.intervalSec);
  syncSpeedUi();
  syncVolumeUi();
  const modeInput = $(`input[name="mode"][value="${state.settings.mode}"]`);
  if (modeInput) modeInput.checked = true;
  const snap = $('#opt-snap');
  if (snap) snap.checked = state.settings.snap;
  const sound = $('#opt-sound');
  if (sound) sound.checked = state.settings.sound;
  syncSetupModeUi();
}

function readFormSettings() {
  const mode = normalizeMode(state.settings.mode);
  return {
    intervalSec: clamp(Number($('#interval')?.value) || DEFAULT_SETTINGS.intervalSec, 4, 60),
    mode,
    snap: state.settings.snap,
    sound: state.settings.sound,
    speed: state.settings.speed,
    volume: state.settings.volume,
  };
}

function persistSettings() {
  store.saveSettings({
    intervalSec: state.settings.intervalSec,
    mode: state.settings.mode,
    snap: state.settings.snap,
    sound: state.settings.sound,
    speed: state.settings.speed,
    volume: state.settings.volume,
  });
}

function setLoading(loading) {
  const form = $('#setup-form');
  const button = $('#load-btn');
  if (form) form.classList.toggle('is-loading', loading);
  if (button) button.disabled = loading;
}

function renderRecentBlock() {
  const recent = store.loadRecent();
  const block = $('#recent-block');
  const list = $('#recent-list');
  if (!block || !list) return;
  block.hidden = recent.length === 0;
  list.innerHTML = renderRecent(recent);
}

function renderHome() {
  const summary = summarizeStats(state.stats, { days: 84 });
  const due = state.anki
    ? state.anki.decks.reduce(
        (sum, deck) => sum + deckSummary(state.anki.cards, deck.id, Date.now()).due,
        0,
      )
    : 0;
  const heat = $('#home-heatmap');
  if (heat) {
    heat.innerHTML = renderContributionGrid(summary.series, { streak: summary.streak });
  }
  setText('#home-streak', `${summary.streak} dia${summary.streak === 1 ? '' : 's'} seguido${summary.streak === 1 ? '' : 's'}`);
  setText('#home-streak-inline', String(summary.streak));
  setText('#home-minutes', String(summary.minutes));
  setText('#home-segments', String(summary.segments));
  setText('#home-anki-due', String(due));
  const ankiCount = $('#home-anki-count');
  if (ankiCount) ankiCount.textContent = String(due);
  const pov = povSummary(POV_STORIES, state.povProgress);
  setText('#home-pov-progress', `${pov.done} de ${pov.total}`);
  renderSavedBlock();
  renderClipsBlock();
}

function syncSetupModeUi() {
  for (const input of $$('input[name="mode"]')) {
    input.checked = input.value === state.settings.mode;
  }
  const copy = {
    dictation: 'Ouça e escreva o que entendeu.',
    cloze: 'Preencha apenas as palavras que faltam.',
    shadowing: 'Fale junto e acompanhe a correção.',
    roleplay: 'Pause quando quiser e responda ao que foi dito.',
  }[state.settings.mode];
  setText('#selected-mode-label', modeLabel());
  setText('#selected-mode-copy', copy || '');
  const loadTag = $('#load-mode-tag');
  if (loadTag) {
    setText('#load-mode-tag', modeLabel());
    loadTag.className = `tag ${modeTagClass()}`;
  }
  setText('#load-mode-help', copy || 'Escolha um vídeo para começar.');
  $('#setup-view')?.classList.toggle('is-roleplay-mode', state.settings.mode === 'roleplay');
}

function renderResumeBlock() {
  const host = $('#resume-card');
  if (!host) return;
  const session = store.loadStoredSession();
  if (!session || session.ended) {
    host.hidden = true;
    host.innerHTML = '';
    return;
  }
  host.hidden = false;
  host.innerHTML = renderResumeCard(session);
}

function showReadySkeleton() {
  const card = $('#ready-card');
  const form = $('#setup-form');
  if (!card) return;
  ensureLoadMode();
  card.hidden = false;
  card.innerHTML = renderReadySkeleton();
  if (form && !state.transcript) form.hidden = true;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderReady(data, startInfo) {
  const card = $('#ready-card');
  const form = $('#setup-form');
  if (!card) return;
  ensureLoadMode();
  card.innerHTML = renderReadyCard({
    transcript: data,
    settings: state.settings,
    startInfo,
  });
  card.hidden = false;
  if (form) form.hidden = true;
  enhanceAllSelects(card);
  refreshCustomSelects();
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function backToSetup() {
  if (state.view === 'session') {
    exitSession({ confirm: false });
    return;
  }
  ensureLoadMode();
  const card = $('#ready-card');
  const form = $('#setup-form');
  if (card) {
    card.hidden = true;
    card.innerHTML = '';
  }
  if (form) form.hidden = false;
  state.transcript = null;
  state.startInfo = null;
  clearUrlError();
  $('#video-url')?.focus();
}

async function fetchAndPrepare({ input, track = null, startMs = null, skeleton = true }) {
  const token = (state.loadToken || 0) + 1;
  state.loadToken = token;
  state.busy = true;
  setLoading(true);
  clearUrlError();
  if (skeleton) showReadySkeleton();
  try {
    const data = await fetchTranscript(input, { track });
    if (token !== state.loadToken) return null;
    const startInfo = resolveStartMs(data.words, startMs);
    state.transcript = data;
    state.sourceInput = input;
    state.trackKey = data.selectedTrack?.key || null;
    state.startInfo = startInfo;
    state.playerError = null;
    state.lastLoad = { input, track: track || null, startMs };
    return { data, startInfo, startMs };
  } catch (error) {
    if (token !== state.loadToken) return null;
    const message =
      error instanceof ApiError
        ? error.message
        : 'Não foi possível carregar este vídeo.';
    showUrlError(message);
    const card = $('#ready-card');
    if (card) {
      card.hidden = true;
      card.innerHTML = '';
    }
    const form = $('#setup-form');
    if (form) form.hidden = false;
    return null;
  } finally {
    if (token === state.loadToken) {
      state.busy = false;
      setLoading(false);
    }
  }
}

async function handleLoadSubmit(event) {
  event.preventDefault();
  if (state.busy) return;
  const input = $('#video-url')?.value.trim() || '';
  if (!input) {
    showUrlError('Cole o link de um vídeo do YouTube.');
    $('#video-url')?.focus();
    return;
  }
  let startMs = null;
  try {
    startMs = parseClockInput($('#start-time')?.value);
  } catch {
    showUrlError('Tempo inválido. Use mm:ss, por exemplo 1:20.');
    return;
  }
  if ($('#start-time')?.value.trim() && startMs === null) {
    showUrlError('Tempo inválido. Use mm:ss, por exemplo 1:20.');
    return;
  }
  state.settings = readFormSettings();
  persistSettings();
  const result = await fetchAndPrepare({ input, startMs });
  if (!result) return;
  renderReady(result.data, result.startInfo);
  store.addRecent({
    videoId: result.data.videoId,
    title: result.data.title,
    author: result.data.author,
    mode: state.settings.mode,
    accuracy: null,
  });
  renderRecentBlock();
}

async function handleTrackChange(trackKey) {
  if (!state.transcript) return;
  const previous = {
    data: state.transcript,
    startInfo: state.startInfo,
  };
  const card = $('#ready-card');
  if (card) {
    card.hidden = false;
    card.innerHTML = renderReadySkeleton();
  }
  const startMs =
    state.lastLoad && state.lastLoad.input === (state.sourceInput || state.transcript.videoId)
      ? state.lastLoad.startMs
      : parseClockInput($('#start-time')?.value);
  const result = await fetchAndPrepare({
    input: state.sourceInput || state.transcript.videoId,
    track: trackKey,
    startMs: startMs ?? null,
    skeleton: false,
  });
  if (!result) {
    if (card && previous.data) {
      state.transcript = previous.data;
      state.startInfo = previous.startInfo;
      renderReady(previous.data, previous.startInfo);
      toast('Não consegui trocar a faixa. A anterior continua selecionada.', 'warn');
    }
    return;
  }
  renderReady(result.data, result.startInfo);
}

// ------------------------------------------------------------- session entry

function setHeader() {
  const data = state.transcript;
  if (!data) return;
  setText('#video-title', data.title || data.videoId);
  setText(
    '#video-subtitle',
    `${data.author || 'YouTube'} · ${formatClock((data.durationMs || 0) / 1000)} · ${currentTrackLabel()} · ${data.wordCount || data.words.length} palavras`,
  );
  setText('#mode-label', modeLabel());
}

function mountPlayer() {
  return new Promise(async (resolve, reject) => {
    if (!state.transcript) {
      reject(new Error('Nada para tocar.'));
      return;
    }
    const overlay = $('#player-status');
    if (overlay) {
      overlay.hidden = false;
      overlay.innerHTML =
        '<div><strong>Carregando o player…</strong>Preparando o vídeo e os controles de precisão.</div>';
    }
    state.player = new EchoPlayer();
    try {
      await state.player.mount($('#player-mount'), state.transcript.videoId, {
        onStateChange: handlePlayerState,
        onError: handlePlayerError,
      });
      state.playerReady = true;
      state.player.setVolume(state.settings.volume);
      syncVolumeUi();
      if (overlay) overlay.hidden = true;
      resolve();
    } catch (error) {
      state.playerReady = false;
      try {
        state.player?.destroy();
      } catch {
        // Ignore.
      }
      state.player = null;
      if (overlay) {
        overlay.hidden = false;
        overlay.innerHTML = `<div><strong>Não foi possível carregar o player</strong>${escapeMessage(error?.message || 'Tente novamente.')}</div>`;
      }
      reject(error);
    }
  });
}

function escapeMessage(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function showPlayerError(title, message, { retry = false, url = '' } = {}) {
  state.playerError = { title, message, retry, url };
  state.phase = 'error';
  stopTick();
  renderPanel();
  updateTransport();
}

function handlePlayerError(message, code) {
  if (state.replayActive) stopListeningReplay({ pause: false });
  stopLiveShadowing({ silent: true });
  state.playerReady = false;
  try {
    state.player?.destroy();
  } catch {
    // The iframe may be gone.
  }
  state.player = null;
  const url = state.transcript
    ? `https://www.youtube.com/watch?v=${state.transcript.videoId}`
    : '';
  showPlayerError(
    code === 101 || code === 150 ? 'Este vídeo não permite incorporação' : 'O player parou',
    message,
    {
      retry: code !== 101 && code !== 150,
      url,
    },
  );
}

function handlePlayerState(code) {
  updatePlayIcon();
  if (
    code === PlayerState.PLAYING &&
    (state.phase === 'idle' ||
      (state.phase === 'paused' && state.pausedReason === 'start'))
  ) {
    state.player?.pause();
    return;
  }
  if (code === PlayerState.PLAYING && state.phase === 'shadowing') {
    const live = state.shadow.live;
    if (live.startPaused) {
      state.player?.pause();
      live.paused = true;
      updateLiveDom();
      updatePlayIcon();
      return;
    }
    live.paused = false;
    if (live.guided?.active) {
      const line = currentLiveLine();
      live.guided.playing = true;
      if (line) live.guided.stopAtMs = line.endMs;
    }
    state.startedAt = performance.now();
    state.lastUiUpdate = 0;
    state.lastTime = -1;
    startTick();
    updateLiveDom();
    setText(
      '#now-label',
      live.guided?.active ? 'Roteiro guiado — acompanhe a linha' : 'Shadowing ao vivo — fale junto',
    );
  }
  if (code === PlayerState.ENDED) {
    if (state.replayActive) {
      finishListeningReplay();
    } else if (state.phase === 'playing') {
      cutNow({ ended: true });
    } else if (state.phase === 'shadowing') {
      scheduleLiveFinish();
    }
    return;
  }
  if (code === PlayerState.PAUSED && state.replayActive && !state.selfPause) {
    const settled = performance.now() - (state.startedAt || 0);
    if (settled < 600) return;
    stopListeningReplay({ announce: true });
    return;
  }
  if (code === PlayerState.PAUSED && state.phase === 'shadowing' && !state.selfPause) {
    const settled = performance.now() - (state.startedAt || 0);
    if (settled < 600) return;
    state.shadow.live.paused = true;
    if (state.shadow.live.guided?.active) state.shadow.live.guided.playing = false;
    stopTick();
    updateLiveDom();
    setText(
      '#now-label',
      state.shadow.live.guided?.active ? 'Roteiro guiado — pausado' : 'Pausado',
    );
    return;
  }
  if (code === PlayerState.PAUSED && state.phase === 'playing' && !state.selfPause && !state.cutting) {
    // Ignore the short paused/seek transition that the iframe emits while a
    // new segment is being cued.
    const settled = performance.now() - (state.startedAt || 0);
    if (settled < 900) return;
    if (state.settings.mode === 'roleplay') {
      enterRoleplayAsk();
      return;
    }
    // The learner clicked the frame or something paused the video. Do not
    // silently lose the segment: show a resume action.
    state.phase = 'paused';
    state.pausedReason = 'manual';
    stopTick();
    renderPanel();
    updateTransport();
    setText('#now-label', 'Pausado');
  }
}

async function enterSession({ autoStart = false, restore = null, prime = false } = {}) {
  if (!state.transcript || !state.startInfo) return;
  if (!restore) state.sessionCreatedAt = null;
  showView('session');
  setHeader();
  syncSpeedUi();
  state.history = Array.isArray(restore?.history) ? restore.history : [];
  state.countedSegments = new Set();
  state.notebookLines = new Set();
  state.pendingWords = [];
  state.pendingWordKeys = new Set();
  state.finishDeckDone = false;
  state.finishDeckName = '';
  state.sessionStartedAt = Date.now();
  state.sessionEndedAt = null;
  state.finishedEarly = false;
  state.lineReview = null;
  state.finishCompare = null;
  state.finishLineDeltas = {};
  state.finishRecorded = false;
  state.finishFilter = 'review';
  state.finishLimit = 12;
  state.attemptPartial = false;
  state.clipReview = null;
  state.lineReview = null;
  stopVoiceTry({ silent: true });
  state.voiceTry.text = '';
  state.voiceTry.result = null;
  state.voiceTry.recognized = '';
  hideSelectionButton();
  if (state.selectionTimer) {
    window.clearInterval(state.selectionTimer);
    state.selectionTimer = null;
  }
  clearLineReviewTimer();
  state.streak = 0;
  state.result = null;
  state.answer = '';
  state.attempts = 0;
  state.endedVideo = false;
  state.autoSkip = 0;
  stopRoleplayListening();
  state.roleplay = emptyRoleplay();
  state.segment.index = state.history.length
    ? Math.max(...state.history.map((item) => Number(item.index) || 0)) + 1
    : 0;
  state.segment.startMs = restore?.positionMs ?? state.startInfo.startMs;
  state.segment.cutMs = state.segment.startMs;
  state.segment.cutTargetMs = Math.min(
    state.segment.startMs + state.settings.intervalSec * 1000,
    state.transcript.durationMs || Number.POSITIVE_INFINITY,
  );
  state.segment.reference = null;
  state.phase = 'idle';
  renderPanel();
  renderHistorySection();
  updateMetrics();
  updateTransport();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (!state.playerReady) {
    try {
      await mountPlayer();
    } catch {
      showPlayerError(
        'Não foi possível carregar o player',
        'Verifique a conexão e tente novamente. O YouTube precisa estar acessível.',
        { retry: true },
      );
      return;
    }
  }

  if (prime && !restore) {
    if (state.settings.mode === 'shadowing' && state.shadow.live.micPermission === 'granted') {
      startLiveShadowing(state.startInfo.startMs, { startPaused: true });
    } else if (state.settings.mode === 'roleplay') {
      state.player.seek(state.startInfo.startMs / 1000);
      state.player.pause();
      state.phase = 'idle';
      renderPanel();
      updateTransport();
      updateMetrics();
      setText('#now-label', 'Pronto para começar');
    } else {
      primeSegment(state.startInfo.startMs);
    }
    return;
  }

  if (restore) {
    if (state.settings.mode === 'shadowing' && state.shadow.live.supported) {
      const live = state.shadow.live;
      live.micManualOff = false;
      live.permissionWarned = false;
      await probeSpeechSupport();
      await ensureLiveMicPermission({ prompt: true });
    }
    const duration = state.transcript.durationMs || 0;
    if (state.segment.startMs >= duration - 500 && duration > 0) {
      state.phase = 'done';
      state.endedVideo = true;
      renderPanel();
      updateTransport();
      updateMetrics();
      return;
    }
    state.player.seek(state.segment.startMs / 1000);
    state.phase = 'paused';
    state.pausedReason = 'restore';
    state.segment.cutTargetMs = Math.min(
      state.segment.startMs + state.settings.intervalSec * 1000,
      duration || Number.POSITIVE_INFINITY,
    );
    renderPanel();
    updateTransport();
    updateMetrics();
    setText('#now-label', 'Sessão salva · retome o trecho');
    return;
  }

  if (autoStart) {
    if (state.settings.mode === 'shadowing' && state.shadow.live.supported && state.shadow.live.micPermission === 'unknown') {
      const live = state.shadow.live;
      live.micManualOff = false;
      live.permissionWarned = false;
      await probeSpeechSupport();
      const granted = await ensureLiveMicPermission({ prompt: true });
      if (!granted && !live.permissionWarned) {
        live.permissionWarned = true;
        toast(micPermissionMessage(), 'warn');
      }
    }
    beginSegment(state.startInfo.startMs);
    window.setTimeout(() => {
      if (!state.playerReady) return;
      if (
        state.phase === 'playing' &&
        state.player &&
        ![PlayerState.PLAYING, PlayerState.BUFFERING].includes(state.player.state())
      ) {
        state.phase = 'paused';
        state.pausedReason = 'autoplay';
        stopTick();
        renderPanel();
        updateTransport();
        setText('#now-label', 'Toque em retomar para começar');
      }
    }, 1600);
  } else {
    state.player.seek(state.segment.startMs / 1000);
    state.phase = 'paused';
    renderPanel();
    updateTransport();
  }
}

// ------------------------------------------------------------------ segments

function segmentDurationMs() {
  return state.settings.intervalSec * 1000;
}

function markSeek(startMs) {
  const now = performance.now();
  state.seekAt = now;
  state.seekTargetMs = startMs;
  state.seekGuardUntil = now + 400;
}

function seekIsSettling(time, now) {
  return (
    now - state.seekAt < 1500 &&
    Math.abs(time * 1000 - state.seekTargetMs) > 1500
  );
}

function primeSegment(startMs) {
  if (!state.transcript || !state.playerReady) return;
  if (state.settings.mode === 'shadowing' || state.settings.mode === 'roleplay') return;
  if (state.replayActive) stopListeningReplay({ pause: true });
  stopLiveShadowing({ silent: true });
  stopRecording({ silent: true, discard: true });
  stopTick();
  const duration = state.transcript.durationMs || 0;
  const safeStart = clamp(startMs, 0, Math.max(0, duration - 100));
  const intervalMs = segmentDurationMs();
  const cut = state.settings.snap
    ? findCutTargetMs(state.transcript.words, safeStart, intervalMs)
    : { targetMs: safeStart + intervalMs };
  const target = duration > 0 ? Math.min(cut.targetMs, duration) : cut.targetMs;
  state.segment.startMs = safeStart;
  state.segment.cutTargetMs = Math.max(safeStart + 120, target);
  state.segment.cutMs = 0;
  state.segment.reference = null;
  state.segment.clozeAnswers = {};
  state.segment.cloze =
    state.settings.mode === 'cloze'
      ? buildCloze(
          referenceForSegment(
            state.transcript.words,
            safeStart,
            state.segment.cutTargetMs,
          ).words,
        )
      : null;
  state.answer = '';
  state.result = null;
  state.attempts = 0;
  state.endedVideo = duration > 0 && state.segment.cutTargetMs >= duration - 250;
  state.phase = 'paused';
  state.pausedReason = 'start';
  state.playerError = null;
  markSeek(safeStart);
  state.player.setRate(state.settings.speed);
  state.player.pause();
  state.player.seek(safeStart / 1000);
  renderPanel();
  updateTransport();
  updateMetrics();
  updatePlayIcon();
  setText('#now-label', 'Pronto para começar');
  saveStored();
}

function beginSegment(startMs, { keepAnswer = false, endMs = null } = {}) {
  if (!state.transcript || !state.playerReady) return;
  stopVoiceTry({ silent: true });
  hideSelectionButton();
  if (state.settings.mode === 'roleplay') {
    startRoleplay(startMs);
    return;
  }
  if (state.settings.mode === 'shadowing') {
    startLiveShadowing(startMs);
    return;
  }
  if (state.replayActive) stopListeningReplay({ pause: true });
  stopLiveShadowing({ silent: true });
  stopRecording({ silent: true, discard: true });
  if (state.shadow.audioUrl) {
    URL.revokeObjectURL(state.shadow.audioUrl);
    state.shadow.audioUrl = '';
  }
  stopTick();

  const duration = state.transcript.durationMs || 0;
  const safeStart = clamp(startMs, 0, Math.max(0, duration - 100));
  if (duration > 0 && safeStart >= duration - 250) {
    finishSession();
    return;
  }
  const intervalMs = segmentDurationMs();
  const cut = state.settings.snap
    ? findCutTargetMs(state.transcript.words, safeStart, intervalMs)
    : { targetMs: safeStart + intervalMs, snapped: false };
  const target = duration > 0
    ? Math.min(cut.targetMs, duration)
    : cut.targetMs;
  const exactEnd = endMs
    ? clamp(Number(endMs) || 0, safeStart + 120, duration || Number(endMs) || 0)
    : 0;

  state.segment.startMs = safeStart;
  state.segment.cutTargetMs = exactEnd || Math.max(safeStart + 120, target);
  state.segment.cutMs = 0;
  state.segment.reference = null;
  state.segment.clozeAnswers = keepAnswer ? state.segment.clozeAnswers || {} : {};
  state.segment.cloze = state.settings.mode === 'cloze'
    ? buildCloze(
        referenceForSegment(
          state.transcript.words,
          safeStart,
          state.segment.cutTargetMs,
        ).words,
      )
    : null;
  if (!keepAnswer) state.answer = '';
  state.result = null;
  state.attempts = 0;
  state.endedVideo = duration > 0 && state.segment.cutTargetMs >= duration - 250;
  state.phase = 'playing';
  state.playerError = null;
  state.lastTime = -1;
  state.lastProgressAt = performance.now();
  state.startedAt = performance.now();
  state.stallNotified = false;
  markSeek(safeStart);

  renderPanel();
  updateTransport();
  updateMetrics();
  updatePlayIcon();
  setText('#now-label', 'Ouvindo…');
  const overlay = $('#player-status');
  if (overlay) overlay.hidden = true;

  state.player.setRate(state.settings.speed);
  state.player.seekAndPlay(safeStart / 1000);
  startTick();
  if (
    ['dictation', 'cloze'].includes(state.settings.mode) &&
    window.matchMedia('(min-width: 981px) and (pointer: fine)').matches
  ) {
    focusAnswer();
  }
  saveStored();
}

function startTick() {
  stopTick();
  state.lastUiUpdate = 0;
  state.tick = window.setInterval(tick, 30);
}

function stopTick() {
  if (state.tick) {
    window.clearInterval(state.tick);
    state.tick = null;
  }
}

function tick() {
  if (!state.player || !state.playerReady) return;
  const time = state.player.time();
  const now = performance.now();

  if (state.roleplay?.replaying) {
    if (now - state.lastUiUpdate > 100) {
      state.lastUiUpdate = now;
      updateTransport(time);
    }
    paintKaraoke($('#roleplay-line'), time, 'roleplayWord');
    if (time * 1000 >= (state.roleplay.replayUntil || 0) - 20) {
      state.roleplay.replaying = false;
      clearPaint('roleplayWord');
      state.selfPause = true;
      state.player.pause();
      window.setTimeout(() => {
        state.selfPause = false;
      }, 300);
      stopTick();
      updateTransport();
      updatePlayIcon();
    }
    return;
  }

  if (state.replayActive) {
    if (now - state.lastUiUpdate > 100) {
      state.lastUiUpdate = now;
      updateTransport(time);
    }
    if (state.phase === 'reviewing') updateReviewKaraoke(time);
    if (
      now >= state.seekGuardUntil &&
      !seekIsSettling(time, now) &&
      time >= state.replayTargetMs / 1000 - 0.002
    ) {
      finishListeningReplay();
    }
    return;
  }

  if (
    state.phase === 'reviewing' &&
    state.voiceTry.active &&
    state.voiceTry.withVideo !== false
  ) {
    updateReviewKaraoke(
      Math.max(0, time - (Number(state.voiceTry.delayMs) || 0) / 1000),
    );
  }

  const phase = state.phase;
  if (!['playing', 'shadowing'].includes(phase)) return;

  if (phase === 'shadowing') {
    if (now - state.lastUiUpdate > 100) {
      state.lastUiUpdate = now;
      updateTransport(time);
    }
    updateLiveShadowing(time, now);
    state.lastTime = time;
    return;
  }

  if (phase === 'playing') {
    if (state.settings.mode === 'roleplay') {
      if (now - state.lastUiUpdate > 100) {
        state.lastUiUpdate = now;
        updateTransport(time);
      }
      state.lastTime = time;
      return;
    }
    if (
      now >= state.seekGuardUntil &&
      !seekIsSettling(time, now) &&
      time >= state.segment.cutTargetMs / 1000 - 0.002
    ) {
      cutNow();
      return;
    }
    if (now - state.lastUiUpdate > 100) {
      state.lastUiUpdate = now;
      updateTransport(time);
      updateCountdown(time);
    }
    const playerState = state.player.state();
    if (playerState === PlayerState.PLAYING) {
      if (time > state.lastTime + 0.002) {
        state.lastProgressAt = now;
        if (state.stallNotified) {
          state.stallNotified = false;
          setText('#now-label', 'Ouvindo…');
        }
      } else if (now - state.lastProgressAt > 1800 && !state.stallNotified) {
        state.stallNotified = true;
        setText('#now-label', 'Anúncio ou carregando… o corte espera o vídeo');
      }
    }
    state.lastTime = time;
  }
}

function updateCountdown(time) {
  const element = $('#countdown');
  if (!element) return;
  const remaining = Math.max(0, state.segment.cutTargetMs / 1000 - time);
  element.textContent = formatDuration(remaining);
}

function transitionDictationToPaused() {
  const title = $('#dictation-title');
  if (!title) return false;
  setExercisePhase('answering');
  setText('#dictation-eyebrow', `Trecho ${state.segment.index + 1} · sua vez`);
  title.textContent = 'Sua vez! Escreva o que ouviu';
  setText(
    '#dictation-sub',
    `${formatPrecise(state.segment.startMs)} → ${formatPrecise(state.segment.cutMs)} · ${formatDuration(
      (state.segment.cutMs - state.segment.startMs) / 1000,
    )}`,
  );
  setText('#dictation-badge', state.attempts > 0 ? `tentativa ${state.attempts + 1}` : 'ditado');
  document.querySelectorAll('#panel-content .listen-bars').forEach((element) => element.remove());
  setText(
    '#dictation-answer-hint',
    state.settings.mode === 'cloze' ? 'Aperte Enter para corrigir' : 'Aperte Enter para enviar',
  );
  const textarea = $('#answer-input');
  if (textarea) textarea.placeholder = 'Escreva aqui o que você entendeu…';
  const foot = $('#panel-content .answer-foot span:first-child');
  if (foot) {
    foot.innerHTML =
      state.settings.mode === 'cloze'
        ? '<kbd>Enter</kbd> corrige · <kbd>Shift</kbd>+<kbd>Enter</kbd> nova linha'
        : '<kbd>Enter</kbd> envia · <kbd>Shift</kbd>+<kbd>Enter</kbd> nova linha';
  }
  const check = $('#check-btn');
  if (check) {
    check.disabled = false;
    check.removeAttribute('aria-disabled');
  }
  setText('#check-label', state.settings.mode === 'cloze' ? 'Corrigir' : 'Enviar');
  const pauseButton = $('#dictation-actions [data-action="pause-now"]');
  if (pauseButton) {
    pauseButton.outerHTML = `<button class="text-link" type="button" data-action="replay">${icon(
      'repeat',
    )} Ouvir de novo</button><button class="text-link" type="button" data-action="replay-slow">Ouvir devagar</button>`;
  }
  const hint = $('#dictation-hint');
  if (hint) {
    hint.innerHTML =
      '<strong>Ouvir de novo não muda a referência.</strong> O trecho volta do mesmo início até o mesmo corte registrado.';
  }
  announcePhase();
  return true;
}

function cutNow({ manual = false, ended = false } = {}) {
  if (state.cutting) return;
  if (!state.playerReady) return;
  state.cutting = true;
  stopTick();
  state.selfPause = true;
  state.player.pause();
  // "Ouvir devagar" vale só para a reprodução avulsa; o corte seguinte volta
  // para a velocidade escolhida nas configurações.
  if (state.playerReady) state.player.setRate(state.settings.speed);
  window.setTimeout(() => {
    state.selfPause = false;
  }, 350);
  const cutMs = Math.max(
    state.segment.startMs,
    Math.round(state.player.time() * 1000),
  );
  const preservedCloze = state.settings.mode === 'cloze' ? captureClozeAnswers() : {};
  state.lastTime = -1;

  if (cutMs <= state.segment.startMs + 200 && !ended) {
    state.phase = 'paused';
    state.pausedReason = 'manual';
    state.cutting = false;
    renderPanel();
    updateTransport();
    return;
  }

  const reference = referenceForSegment(
    state.transcript.words,
    state.segment.startMs,
    cutMs,
  );
  state.segment.cutMs = cutMs;
  state.segment.reference = reference;
  state.segment.cloze = state.settings.mode === 'cloze' ? buildCloze(reference.words) : null;
  state.segment.clozeAnswers = preservedCloze;

  if (!reference.words.length && !manual && !ended && state.autoSkip < 2) {
    state.autoSkip += 1;
    toast('Sem fala neste trecho — seguindo para o próximo.', 'warn');
    state.segment.index += 1;
    state.cutting = false;
    beginSegment(cutMs + 120);
    return;
  }

  if (!reference.words.length && ended) {
    state.cutting = false;
    finishSession();
    return;
  }

  if (!reference.words.length && !manual) {
    state.cutting = false;
    state.phase = 'paused';
    state.pausedReason = 'manual';
    renderPanel();
    updateTransport();
    toast('Não encontrei fala nos próximos trechos. Use “Pular trecho”.', 'warn');
    return;
  }

  if (!reference.words.length && manual) {
    state.cutting = false;
    state.phase = 'paused';
    state.pausedReason = 'manual';
    renderPanel();
    updateTransport();
    toast('Sem fala neste ponto do vídeo. Retome ou pule o trecho.', 'warn');
    return;
  }

  state.autoSkip = 0;
  if (ended) state.endedVideo = true;
  state.result = null;
  state.attempts = 0;
  state.phase = state.settings.mode === 'shadowing' ? 'shadowing' : 'answering';
  state.cutting = false;

  const canTransition =
    state.settings.mode === 'dictation' &&
    Boolean($('#dictation-title')) &&
    Boolean($('#dictation-actions [data-action="pause-now"]'));
  if (canTransition) transitionDictationToPaused();
  else renderPanel();
  renderHistorySection();
  updateMetrics();
  updateTransport();
  updatePlayIcon();
  focusAnswer();
  if (window.matchMedia('(max-width: 980px)').matches) {
    window.setTimeout(() => {
      $('#practice-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }
  if (state.settings.sound) playCue('pause');
  saveStored();
  if (state.phase === 'answering') {
    setText('#now-label', 'Pausado — pode escrever');
  } else {
    setText('#now-label', 'Shadowing — ouça e repita');
    setText('#segment-range', `${formatClock(state.segment.startMs / 1000)}–${formatClock(cutMs / 1000)}`);
  }
}

function setReplayButtonsDisabled(disabled) {
  document
    .querySelectorAll('[data-action="replay"], [data-action="replay-slow"]')
    .forEach((button) => {
      if (button instanceof HTMLButtonElement) button.disabled = disabled;
    });
}

function startListeningReplay({ slow = false } = {}) {
  if (state.replayActive || !state.playerReady || !state.segment.cutMs) return false;
  state.replayActive = true;
  state.replayTargetMs = state.segment.cutMs;
  state.lastUiUpdate = 0;
  state.startedAt = performance.now();
  markSeek(state.segment.startMs);
  state.player.setRate(slow ? Math.min(0.75, Number(state.settings.speed) || 1) : state.settings.speed);
  state.player.seekAndPlay(state.segment.startMs / 1000);
  if (state.phase === 'answering') {
    setExercisePhase('replaying');
    setText('#dictation-eyebrow', `Repetindo · trecho ${state.segment.index + 1}`);
  } else if (state.phase === 'reviewing') {
    setExercisePhase('replaying', 'Repetindo o trecho');
  }
  setText('#now-label', 'Repetindo o trecho…');
  setReplayButtonsDisabled(true);
  const live = $('#phase-live');
  if (live) live.textContent = 'Repetindo o trecho.';
  updatePlayIcon();
  updateTransport();
  startTick();
  return true;
}

function stopListeningReplay({ pause = true, announce = false, focus = false } = {}) {
  if (!state.replayActive) return;
  state.replayActive = false;
  state.replayTargetMs = 0;
  clearReviewKaraoke();
  if (pause && state.playerReady) {
    state.player.pause();
    state.player.setRate(state.settings.speed);
    state.selfPause = true;
    window.setTimeout(() => {
      state.selfPause = false;
    }, 300);
  }
  stopTick();
  setReplayButtonsDisabled(false);
  if (state.phase === 'answering') {
    setExercisePhase('answering');
    setText('#dictation-eyebrow', `Trecho ${state.segment.index + 1} · sua vez`);
    setText('#now-label', 'Pausado — pode escrever');
  } else if (state.phase === 'reviewing') {
    setExercisePhase('reviewing');
    setText('#now-label', 'Correção pronta — veja o diff');
  }
  updatePlayIcon();
  updateTransport();
  if (announce) announcePhase();
  if (focus && state.phase === 'answering') focusAnswer();
}

function finishListeningReplay() {
  stopListeningReplay({ pause: true, announce: true, focus: true });
}

function submitCloze() {
  if (state.phase !== 'answering' || !state.segment.reference) return;
  if (state.replayActive) stopListeningReplay({ pause: true });
  const reference = state.segment.reference;
  const cloze = state.segment.cloze;
  if (!cloze?.hiddenCount) {
    toast('As lacunas ainda não estão prontas. Ouça o trecho e tente de novo.', 'warn');
    return;
  }
  const answers = readClozeAnswers();
  const hidden = cloze.items.filter((item) => item.hidden);
  const filledCount = hidden.filter((item) => String(answers[String(item.startMs)] || '').trim()).length;
  if (!filledCount) {
    toast('Preencha pelo menos uma lacuna antes de corrigir.', 'warn');
    focusAnswer();
    return;
  }

  const hiddenByStart = new Map(hidden.map((item) => [String(item.startMs), item]));
  const filledWords = reference.words.map((word) => {
    const item = hiddenByStart.get(String(word.startMs));
    if (!item) return word.display;
    return String(answers[String(word.startMs)] || '').trim();
  });
  const filledLine = joinTokens(filledWords);

  let blankCorrect = 0;
  let blankWrong = 0;
  let blankMissing = 0;
  for (const item of hidden) {
    const typed = String(answers[String(item.startMs)] || '').trim();
    if (!typed) {
      blankMissing += 1;
      continue;
    }
    const check = scoreAttempt([item.display], typed);
    if (check.correct === 1 && check.extras === 0) blankCorrect += 1;
    else blankWrong += 1;
  }

  const result = scoreAttempt(reference.words, filledLine);
  result.cloze = true;
  result.blankTotal = hidden.length;
  result.blankCorrect = blankCorrect;
  result.blankWrong = blankWrong;
  result.blankMissing = blankMissing;
  result.total = hidden.length;
  result.correct = blankCorrect;
  result.substitutions = blankWrong;
  result.missing = blankMissing;
  result.extras = 0;
  result.accuracy = Math.round((blankCorrect / Math.max(1, hidden.length)) * 1000) / 10;
  result.perfect = blankCorrect === hidden.length;

  state.answer = filledLine;
  state.result = result;
  state.attempts += 1;
  state.phase = 'reviewing';
  upsertHistory();
  state.streak = result.accuracy >= 85 ? state.streak + 1 : 0;
  renderPanel();
  renderHistorySection();
  updateMetrics();
  updateTransport();
  saveStored();
  if (result.perfect && state.settings.sound) playCue('good');
  setText('#now-label', 'Correção pronta — veja o diff');
  updateCountdown(state.player.time());
}

function submitAnswer() {
  if (state.settings.mode === 'cloze') {
    submitCloze();
    return;
  }
  if (state.phase !== 'answering' || !state.segment.reference) return;
  if (state.replayActive) stopListeningReplay({ pause: true });
  const textarea = $('#answer-input');
  const answer = textarea?.value?.trim() || '';
  if (!answer) {
    toast('Escreva algo antes de enviar - ou pule o trecho.', 'warn');
    textarea?.focus();
    return;
  }
  state.answer = textarea.value;
  state.result = scoreAttempt(state.segment.reference.words, state.answer);
  state.attempts += 1;
  state.phase = 'reviewing';
  upsertHistory();
  state.streak = state.result.accuracy >= 85 ? state.streak + 1 : 0;
  renderPanel();
  renderHistorySection();
  updateMetrics();
  updateTransport();
  saveStored();
  if (state.result.perfect && state.settings.sound) playCue('good');
  setText('#now-label', 'Correção pronta — veja o diff');
  updateCountdown(state.player.time());
}

function upsertHistory() {
  if (!state.segment.reference || !state.result) return;
  const existing = state.history.findIndex((item) => item.index === state.segment.index);
  const record = {
    index: state.segment.index,
    startMs: state.segment.startMs,
    endMs: state.segment.cutMs,
    refText: state.segment.reference.text,
    answer: state.answer,
    result: state.result,
    attempts: state.attempts,
    accuracy: state.result.accuracy,
    updatedAt: new Date().toISOString(),
  };
  if (existing >= 0) state.history[existing] = record;
  else state.history.push(record);
  state.history.sort((a, b) => a.index - b.index);
  if (state.history.length > 120) state.history = state.history.slice(-120);
  if (existing < 0) {
    noteMisses(state.result, state.segment.reference.text);
    recordPracticeOnce(`segment:${state.segment.index}`, {
      seconds: Math.max(0, (state.segment.cutMs - state.segment.startMs) / 1000),
      segments: 1,
      correct: state.result.correct,
      total: state.result.total,
    });
  }
}

function saveProfile() {
  store.saveProfile(state.profile);
}

function pushPendingWord(word, context = '') {
  // Shadowing produces too many words; it never feeds the Anki queue.
  if (state.settings.mode === 'shadowing') return false;
  const clean = String(word ?? '')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .trim();
  if (!clean) return false;
  const key = clean.toLowerCase();
  if (state.pendingWordKeys.has(key)) return false;
  state.pendingWordKeys.add(key);
  state.pendingWords.push({
    word: clean,
    context: String(context || '').slice(0, 220),
  });
  return true;
}

function currentReferenceContext() {
  const live = state.shadow.live;
  if (live?.active) return currentLiveLine()?.reference?.text || '';
  return state.segment.reference?.text || '';
}

function queueAnkiWord(word, context = '') {
  const clean = String(word ?? '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').trim();
  if (!clean) return false;
  if (state.phase === 'done' && state.finishDeckDone) {
    toast('O envio desta sessão já foi concluído. Abra o Anki para ver o baralho.', 'warn');
    return false;
  }
  if (state.pendingWordKeys.has(clean.toLowerCase())) {
    toast(`“${clean}” já está na fila do Anki desta sessão.`, '');
    return false;
  }
  pushPendingWord(clean, context);
  if (state.phase === 'done') renderPanel();
  toast(
    state.phase === 'done'
      ? `“${clean}” entrou na lista do resumo.`
      : `“${clean}” entra no Anki quando a sessão terminar.`,
    '',
  );
  return true;
}

function noteMisses(result, context) {
  if (!result?.ops?.length) return;
  let changed = false;
  for (const op of result.ops) {
    if (op.type !== 'substitution' && op.type !== 'missing') continue;
    pushPendingWord(op.refWord, context);
    if (recordWordMiss(state.profile, op.refWord)) changed = true;
  }
  if (changed) saveProfile();
}

function refreshAnkiBadge() {
  const badge = $('#anki-count');
  if (!badge) return;
  const anki = state.anki;
  const now = Date.now();
  const due = anki
    ? anki.decks.reduce((sum, deck) => sum + deckSummary(anki.cards, deck.id, now).due, 0)
    : 0;
  badge.textContent = String(due);
  badge.hidden = due === 0;
  const button = $('#anki-btn');
  if (button) button.setAttribute('aria-label', `Anki (${due} cartões para revisar)`);
  const homeAnki = $('#home-anki-count');
  if (homeAnki) homeAnki.textContent = String(due);
  const homeDue = $('#home-anki-due');
  if (homeDue) homeDue.textContent = String(due);
}

function recordPracticeOnce(key, { seconds = 0, segments = 1, correct = 0, total = 0 } = {}) {
  if (state.countedSegments.has(key)) return;
  state.countedSegments.add(key);
  state.stats = addPractice(state.stats, { seconds, segments, correct, total });
  store.saveStats(state.stats);
  if (total > 0) {
    recordSegmentScore(state.profile, { accuracy: (correct / total) * 100 });
    saveProfile();
  }
}

function refreshNotebookBadge() {
  const badge = $('#notebook-count');
  const summary = notebookSummary(state.notebook);
  if (!badge) return;
  badge.textContent = String(summary.total);
  badge.hidden = summary.total === 0;
  const button = $('#notebook-btn');
  if (button) button.setAttribute('aria-label', `Caderno de palavras (${summary.total})`);
}

function retrySegment() {
  if (!state.segment.reference) return;
  if (state.replayActive) stopListeningReplay({ pause: true });
  state.phase = 'answering';
  state.answer = '';
  state.result = null;
  if (state.settings.mode === 'cloze') state.segment.clozeAnswers = {};
  renderPanel();
  updateTransport();
  setText('#now-label', 'Pausado — pode escrever');
  focusAnswer();
}

function nextSegment() {
  if (!state.transcript) return;
  if (state.phase === 'shadowing') {
    toast('No shadowing ao vivo o vídeo segue contínuo.', 'warn');
    return;
  }
  const now = performance.now();
  if (now - (state.lastNavigateAt || 0) < 350) return;
  state.lastNavigateAt = now;
  if (
    state.smart.active &&
    state.result &&
    state.result.accuracy < 70 &&
    state.smart.redoForIndex !== state.segment.index
  ) {
    state.smart.redoForIndex = state.segment.index;
    toast('Trecho difícil: vamos repetir uma vez.', '');
    beginSegment(state.segment.startMs);
    return;
  }
  if (state.smart.active) state.smart.redoForIndex = null;
  if (state.replayActive) stopListeningReplay({ pause: true });
  stopLiveShadowing({ silent: true });
  stopRecording({ silent: true, discard: true });
  state.autoSkip = 0;
  if (state.endedVideo) {
    finishSession();
    return;
  }
  const duration = state.transcript.durationMs || 0;
  const nextStart = state.segment.cutMs || state.segment.startMs;
  if (duration > 0 && nextStart >= duration - 250) {
    finishSession();
    return;
  }
  state.segment.index += 1;
  state.endedVideo = false;
  beginSegment(nextStart);
}

function skipSegment() {
  if (!state.transcript) return;
  if (state.phase === 'shadowing') {
    toast('No shadowing ao vivo o vídeo segue contínuo.', 'warn');
    return;
  }
  const now = performance.now();
  if (now - (state.lastNavigateAt || 0) < 350) return;
  state.lastNavigateAt = now;
  if (state.replayActive) stopListeningReplay({ pause: true });
  if (state.phase === 'idle') {
    beginSegment(state.startInfo.startMs);
    return;
  }
  if (!state.playerReady) return;
  stopLiveShadowing({ silent: true });
  stopRecording({ silent: true, discard: true });
  state.autoSkip = 0;
  const duration = state.transcript.durationMs || 0;
  let nextStart = state.segment.cutMs || state.segment.startMs;
  if (state.phase === 'playing') {
    nextStart = state.segment.cutTargetMs;
    state.player.pause();
    stopTick();
  }
  state.segment.index += 1;
  state.endedVideo = false;
  toast('Trecho pulado.');
  if (duration > 0 && nextStart >= duration - 250) {
    finishSession();
    return;
  }
  beginSegment(Math.max(state.segment.startMs + 500, nextStart));
}

function buildSessionSummary() {
  const list = Array.isArray(state.history) ? state.history : [];
  const total = list.reduce((sum, item) => sum + (item.result?.total || 0), 0);
  const correct = list.reduce((sum, item) => sum + (item.result?.correct || 0), 0);
  const attempts = list.reduce((sum, item) => sum + (item.attempts || 1), 0);
  const sorted = [...list].sort(
    (a, b) => (b.result?.accuracy || 0) - (a.result?.accuracy || 0),
  );
  const start = state.sessionStartedAt || Date.now();
  const end = state.sessionEndedAt || Date.now();
  return {
    mode: modeLabel(),
    segments: list.length,
    attempts,
    words: total,
    correct,
    accuracy: total ? Math.round((correct / total) * 1000) / 10 : null,
    seconds: Math.max(0, Math.round((end - start) / 1000)),
    best: sorted[0] || null,
    worst: sorted[sorted.length - 1] || null,
    pending: state.pendingWords.length,
    finishedEarly: state.finishedEarly,
  };
}

const SAVED_LIMIT = 24;
const SAVED_ATTEMPT_LIMIT = 12;

function savedVideoItems() {
  return Array.isArray(state.savedVideos?.items) ? state.savedVideos.items : [];
}

function savedVideo(videoId) {
  return savedVideoItems().find((item) => item.videoId === videoId) || null;
}

function renderSavedBlock() {
  const block = $('#saved-block');
  const list = $('#saved-list');
  if (!block || !list) return;
  const items = savedVideoItems();
  block.hidden = items.length === 0;
  list.innerHTML = renderSavedVideos(items);
}

function persistSavedVideos() {
  store.saveSavedVideos(state.savedVideos);
  renderSavedBlock();
}

// Lines are keyed by their start time, not by index: a retry can start in the
// middle of the video and the line indexes restart from zero.
function reviewLinesForFinish() {
  const lines = new Map();
  const add = (entry) => {
    const startMs = Math.max(0, Math.round(Number(entry.startMs) || 0));
    if (!startMs && !entry.text) return;
    const key = String(startMs);
    const current = lines.get(key);
    if (!current) {
      lines.set(key, {
        key,
        startMs,
        endMs: Math.max(startMs, Math.round(Number(entry.endMs) || startMs)),
        text: String(entry.text || '').trim(),
        answer: String(entry.answer || '').trim(),
        accuracy: entry.accuracy == null ? null : Number(entry.accuracy),
        attempts: Number(entry.attempts) || 0,
      });
      return;
    }
    if (entry.text) current.text = String(entry.text).trim();
    if (entry.endMs) current.endMs = Math.max(current.startMs, Math.round(Number(entry.endMs)));
    if (entry.accuracy != null) current.accuracy = Number(entry.accuracy);
    if (entry.answer) current.answer = String(entry.answer);
    if (entry.attempts) current.attempts = Number(entry.attempts);
  };
  for (const record of state.history || []) {
    add({
      startMs: record.startMs,
      endMs: record.endMs,
      text: record.refText,
      answer: record.answer,
      accuracy: record.result?.accuracy ?? null,
      attempts: record.attempts || 1,
    });
  }
  if (state.settings.mode === 'shadowing') {
    for (const line of state.shadow.live?.lines || []) {
      add({
        startMs: line.startMs,
        endMs: line.endMs,
        text: line.reference?.text,
        accuracy: null,
      });
    }
  }
  return [...lines.values()]
    .filter((line) => line.text)
    .sort((a, b) => a.startMs - b.startMs);
}

function updateSavedLineBest(item) {
  item.lineBest = { ...(item.lineBest || {}) };
  for (const record of state.history || []) {
    const accuracy = record.result?.accuracy;
    if (accuracy == null) continue;
    const key = String(Math.round(Number(record.startMs) || 0));
    item.lineBest[key] = Math.max(Number(item.lineBest[key]) || 0, accuracy);
  }
  item.lineCount = Math.max(item.lineCount || 0, state.history.length);
  item.settings = {
    mode: state.settings.mode,
    intervalSec: state.settings.intervalSec,
    speed: state.settings.speed,
    snap: state.settings.snap,
  };
  item.updatedAt = new Date().toISOString();
}

function recordSavedAttempt(item) {
  const summary = buildSessionSummary();
  if (!summary.segments) return null;
  const at = new Date(state.sessionEndedAt || Date.now()).toISOString();
  const attempt = {
    at,
    average: summary.accuracy,
    correct: summary.correct,
    total: summary.words,
  };
  item.attempts = [...(item.attempts || []), attempt].slice(-SAVED_ATTEMPT_LIMIT);
  item.last = attempt;
  if (!item.best || (attempt.average ?? 0) > (item.best.average ?? 0)) {
    item.best = attempt;
  }
  updateSavedLineBest(item);
  item.updatedAt = at;
  return attempt;
}

function savedClipItems() {
  return Array.isArray(state.savedClips?.items) ? state.savedClips.items : [];
}

function renderClipsBlock() {
  const block = $('#clips-block');
  const list = $('#clips-list');
  if (!block || !list) return;
  const items = savedClipItems();
  block.hidden = items.length === 0;
  list.innerHTML = renderSavedClips(items);
}

function persistClips() {
  store.saveClips(state.savedClips);
  renderClipsBlock();
}

function saveCurrentClip() {
  if (!state.transcript || !state.result) return;
  const startMs = Math.round(state.segment.startMs || 0);
  const endMs = Math.round(state.segment.cutMs || state.segment.cutTargetMs || 0);
  const text = state.segment.reference?.text || state.result.refText || '';
  if (!text) return;
  const existing = savedClipItems().find(
    (clip) =>
      clip.videoId === state.transcript.videoId &&
      Math.round(clip.startMs) === startMs &&
      Math.round(clip.endMs) === endMs,
  );
  if (existing) {
    toast('Este trecho já está salvo.');
    return;
  }
  const clip = {
    id: `clip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    videoId: state.transcript.videoId,
    title: state.transcript.title || state.transcript.videoId,
    trackKey: state.trackKey || null,
    mode: state.settings.mode,
    startMs,
    endMs,
    text,
    answer: String(state.answer || ''),
    accuracy: state.result.accuracy ?? null,
    correct: state.result.correct || 0,
    total: state.result.total || 0,
    createdAt: new Date().toISOString(),
  };
  state.savedClips.items.unshift(clip);
  if (state.savedClips.items.length > 60) state.savedClips.items.length = 60;
  persistClips();
  const button = $('[data-action="save-clip"]');
  if (button) button.textContent = 'trecho salvo';
  toast('Trecho salvo. Abra “Trechos salvos” na home para revisar.');
}

function currentClipSaved() {
  if (!state.transcript || !state.result) return false;
  const startMs = Math.round(state.segment.startMs || 0);
  const endMs = Math.round(state.segment.cutMs || state.segment.cutTargetMs || 0);
  return savedClipItems().some(
    (clip) =>
      clip.videoId === state.transcript.videoId &&
      Math.round(clip.startMs) === startMs &&
      Math.round(clip.endMs) === endMs,
  );
}

function voiceTone(accuracy) {
  if (accuracy == null) return '';
  if (accuracy >= 85) return 'is-ok';
  if (accuracy >= 60) return 'is-mid';
  return 'is-low';
}

function updateVoiceTryUi() {
  const voice = state.voiceTry;
  const score = $('#voice-try-score');
  const text = $('#voice-try-text');
  const start = $('[data-action="voice-start"]');
  const stop = $('[data-action="voice-stop"]');
  const accuracy = voice.result?.accuracy ?? null;
  if (score) {
    score.textContent = accuracy == null ? '—' : Math.round(accuracy) + '%';
    score.className = 'voice-try-score ' + voiceTone(accuracy);
  }
  if (text) {
    text.textContent = voice.listening
      ? voice.recognized || 'Ouvindo…'
      : voice.recognized || 'Fale a frase e veja a correção em tempo real.';
  }
  if (start) {
    start.disabled = Boolean(voice.listening);
    start.innerHTML = icon('mic') + ' ' + (voice.active ? 'Falar de novo' : 'Falar');
  }
  if (stop) stop.hidden = !voice.listening;
  for (const button of $$('[data-action="voice-mode"]')) {
    const withVideo = button.dataset.video === '1';
    button.classList.toggle('is-active', withVideo === (voice.withVideo !== false));
    button.setAttribute('aria-pressed', String(withVideo === (voice.withVideo !== false)));
  }
}

function syncVoiceTryOpen() {
  const host = $('#voice-try');
  if (!host) return;
  host.classList.toggle('is-open', Boolean(state.voiceTry.open));
  host
    .querySelector('[data-action="voice-toggle"]')
    ?.setAttribute('aria-expanded', String(Boolean(state.voiceTry.open)));
}

function toggleVoiceTry() {
  state.voiceTry.open = !state.voiceTry.open;
  syncVoiceTryOpen();
}

function stopVoiceTry({ silent = false } = {}) {
  const voice = state.voiceTry;
  voice.active = false;
  voice.listening = false;
  if (voice.timer) {
    window.clearTimeout(voice.timer);
    voice.timer = null;
  }
  if (voice.videoTimer) {
    window.clearInterval(voice.videoTimer);
    voice.videoTimer = null;
  }
  if (voice.withVideo !== false) state.player?.pause();
  clearReviewKaraoke();
  const recognizer = voice.recognizer;
  voice.recognizer = null;
  if (recognizer) {
    try {
      recognizer.stop();
    } catch {
      // Already stopped.
    }
  }
  if (!silent) updateVoiceTryUi();
  if (state.phase === 'reviewing') setText('#now-label', 'Correção pronta');
}

function startVoiceVideo() {
  const voice = state.voiceTry;
  if (!voice.active || !state.playerReady) return;
  clearReviewKaraoke();
  state.player.setRate(state.settings.speed);
  state.player.seekAndPlay(state.segment.startMs / 1000);
  const endMs = state.segment.cutMs || state.segment.cutTargetMs;
  if (voice.videoTimer) window.clearInterval(voice.videoTimer);
  voice.videoTimer = window.setInterval(() => {
    if (!voice.active) {
      window.clearInterval(voice.videoTimer);
      voice.videoTimer = null;
      clearReviewKaraoke();
      return;
    }
    const time = state.player?.time() || 0;
    updateReviewKaraoke(Math.max(0, time - (Number(voice.delayMs) || 0) / 1000));
    if (time * 1000 >= endMs + 600) {
      state.player?.pause();
      window.clearInterval(voice.videoTimer);
      voice.videoTimer = null;
      clearReviewKaraoke();
    }
  }, 150);
}

async function startVoiceTry() {
  if (state.settings.mode === 'roleplay' || !state.segment.reference?.words?.length) return;
  if (!isLiveSpeechSupported()) {
    toast('Reconhecimento de fala indisponível neste navegador.', 'warn');
    return;
  }
  if (state.voiceTry.listening) return;
  const granted = await ensureLiveMicPermission({ prompt: true });
  if (!granted) {
    toast(micPermissionMessage(), 'warn');
    return;
  }
  stopVoiceTry({ silent: true });
  const voice = state.voiceTry;
  voice.active = true;
  voice.listening = true;
  voice.open = true;
  voice.text = '';
  voice.interim = '';
  voice.recognized = '';
  voice.result = null;
  const recognizer = createLiveRecognizer({
    lang: state.shadow.live.lang || 'en-US',
    onResult: ({ finalChunk, interim }) => {
      if (!voice.active) return;
      if (finalChunk) voice.text = (voice.text + ' ' + finalChunk).trim();
      voice.interim = interim || '';
      voice.recognized = (voice.text + ' ' + voice.interim).trim();
      if (voice.recognized) {
        const result = scoreAttempt(state.segment.reference.words, voice.recognized);
        if (result.total) voice.result = result;
      }
      updateVoiceTryUi();
    },
    onError: (code) => {
      if (code === 'no-speech' || code === 'aborted') return;
      stopVoiceTry({ silent: true });
      toast(
        code === 'not-allowed'
          ? 'Permissão do microfone negada. Libere o acesso no navegador.'
          : 'O reconhecimento falhou. Tente de novo.',
        'warn',
      );
    },
    onEnd: () => {
      if (!voice.active) return;
      voice.listening = false;
      updateVoiceTryUi();
      window.setTimeout(() => {
        if (!voice.active || voice.listening) return;
        try {
          recognizer.start();
          voice.listening = true;
          updateVoiceTryUi();
        } catch {
          // The next tap starts a new attempt.
        }
      }, 300);
    },
  });
  if (!recognizer) {
    voice.active = false;
    toast('Reconhecimento de fala indisponível neste navegador.', 'warn');
    updateVoiceTryUi();
    return;
  }
  voice.recognizer = recognizer;
  try {
    recognizer.start();
  } catch {
    voice.listening = false;
  }
  if (voice.withVideo !== false) startVoiceVideo();
  else state.player?.pause();
  setText('#now-label', voice.withVideo !== false ? 'Tentando falando — com vídeo' : 'Tentando falando — sem vídeo');
  voice.timer = window.setTimeout(() => stopVoiceTry({ silent: true }), 20000);
  syncVoiceTryOpen();
  updateVoiceTryUi();
}

function setVoiceMode(withVideo) {
  const voice = state.voiceTry;
  voice.withVideo = Boolean(withVideo);
  if (voice.active) {
    if (voice.withVideo) startVoiceVideo();
    else {
      state.player?.pause();
      if (voice.videoTimer) {
        window.clearInterval(voice.videoTimer);
        voice.videoTimer = null;
      }
      clearReviewKaraoke();
    }
  }
  updateVoiceTryUi();
}

function hideSelectionButton() {
  const button = $('#selection-play');
  if (button) button.hidden = true;
  state.selectionRange = null;
}

function updateSelectionButton() {
  const button = $('#selection-play');
  if (!button) return;
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) {
    hideSelectionButton();
    return;
  }
  const range = selection.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const element = node.nodeType === 1 ? node : node.parentElement;
  const line = element?.closest?.('.js-ref-line');
  if (!line) {
    hideSelectionButton();
    return;
  }
  let words = [];
  try {
    words = [...line.querySelectorAll('[data-start][data-end]')].filter((word) =>
      range.intersectsNode(word),
    );
  } catch {
    hideSelectionButton();
    return;
  }
  if (!words.length) {
    hideSelectionButton();
    return;
  }
  const startMs = Math.min(...words.map((word) => Number(word.dataset.start)));
  const endMs = Math.max(...words.map((word) => Number(word.dataset.end)));
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    hideSelectionButton();
    return;
  }
  state.selectionRange = { startMs, endMs };
  const rect = range.getBoundingClientRect();
  button.hidden = false;
  button.style.top =
    Math.round(rect.top > 44 ? rect.top - 34 : rect.bottom + 6) + 'px';
  button.style.left = Math.round(rect.left + rect.width / 2) + 'px';
  button.textContent = 'Ouvir seleção · ' + (Math.round((endMs - startMs) / 100) / 10) + 's';
}

function playSelection() {
  const selection = state.selectionRange;
  if (!selection || !state.playerReady) return;
  state.player.setRate(state.settings.speed);
  state.player.seekAndPlay(selection.startMs / 1000);
  setText('#now-label', 'Ouvindo a seleção');
  if (state.selectionTimer) {
    window.clearInterval(state.selectionTimer);
    state.selectionTimer = null;
  }
  state.selectionTimer = window.setInterval(() => {
    if ((state.player?.time() || 0) * 1000 >= selection.endMs + 120) {
      state.player?.pause();
      window.clearInterval(state.selectionTimer);
      state.selectionTimer = null;
      if (state.phase === 'reviewing') setText('#now-label', 'Correção pronta');
    }
  }, 120);
}

async function removeSavedClip(clipId) {
  const clip = savedClipItems().find((item) => item.id === clipId);
  if (!clip) return;
  const ok = await openConfirmDialog({
    title: 'Remover trecho salvo?',
    message: `“${clip.text.slice(0, 80)}${clip.text.length > 80 ? '…' : ''}” sai da lista.`,
    detail: 'O vídeo e o progresso geral continuam intactos.',
    tag: 'trecho',
    tone: 'danger',
    confirmLabel: 'Remover trecho',
  });
  if (!ok) return;
  state.savedClips.items = savedClipItems().filter((item) => item.id !== clipId);
  persistClips();
  toast('Trecho removido dos salvos.');
}

async function openSavedClip(clipId) {
  const clip = savedClipItems().find((item) => item.id === clipId);
  if (!clip || state.sessionStarting) return;
  state.sessionStarting = true;
  try {
    state.settings = normalizeSettings({
      ...state.settings,
      mode: clip.mode || 'dictation',
    });
    persistSettings();
    applySettingsToForm();
    ensureLoadMode();
    const input = $('#video-url');
    if (input) input.value = clip.videoId;
    const ready = await fetchAndPrepare({
      input: clip.videoId,
      track: clip.trackKey || null,
    });
    if (!ready) return;
    await enterSession({ prime: true });
    stopLiveShadowing({ silent: true });
    state.clipReview = clip;
    state.history = [
      {
        index: 0,
        startMs: clip.startMs,
        endMs: clip.endMs,
        refText: clip.text,
        answer: clip.answer || '',
        result: {
          accuracy: clip.accuracy,
          correct: clip.correct || 0,
          total: clip.total || 0,
          alignedRef: [],
          alignedUser: [],
          ops: [],
          refText: clip.text,
        },
        attempts: 1,
        accuracy: clip.accuracy,
      },
    ];
    state.lineReview = {
      key: String(clip.startMs),
      startMs: clip.startMs,
      endMs: clip.endMs,
      text: clip.text,
      answer: clip.answer || '',
      accuracy: clip.accuracy,
      attempts: 1,
      active: true,
      scrollY: 0,
    };
    state.phase = 'done';
    state.finishedEarly = true;
    state.sessionEndedAt = Date.now();
    state.player?.pause();
    state.player?.seek(clip.startMs / 1000);
    renderPanel();
    updateTransport();
    updateMetrics();
    renderHistorySection();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      if (!state.clipReview) return;
      if (!state.playerReady) return;
      const volume = state.settings.volume;
      state.player.setVolume(0);
      state.player.seekAndPlay(clip.startMs / 1000);
      window.setTimeout(() => {
        if (!state.clipReview) return;
        state.player.pause();
        state.player.seek(clip.startMs / 1000);
        state.player.setVolume(volume);
        updateTransport();
      }, 700);
    }, 800);
  } finally {
    state.sessionStarting = false;
  }
}

function prepareFinishReview() {
  state.finishFilter = 'review';
  state.finishLimit = 12;
  state.finishLineDeltas = {};
  state.finishRecorded = false;
  state.finishCompare = null;
  const videoId = state.transcript?.videoId;
  const item = videoId ? savedVideo(videoId) : null;
  const lines = reviewLinesForFinish();
  const lowCount = lines.filter(
    (line) => line.accuracy != null && line.accuracy < 85,
  ).length;
  state.finishFilter = lowCount ? 'review' : 'all';
  if (!item || !state.history.length) return;
  if (state.attemptPartial || state.finishedEarly) {
    updateSavedLineBest(item);
    persistSavedVideos();
    return;
  }

  const previousBest = item.best ? { ...item.best } : null;
  const deltas = {};
  for (const record of state.history) {
    const key = String(Math.round(Number(record.startMs) || 0));
    const best = Number(item.lineBest?.[key]);
    const accuracy = record.result?.accuracy;
    if (!Number.isFinite(best) || accuracy == null) continue;
    const delta = Math.round((accuracy - best) * 10) / 10;
    if (delta !== 0) deltas[key] = delta;
  }
  const attempt = recordSavedAttempt(item);
  state.finishRecorded = Boolean(attempt);
  state.finishLineDeltas = deltas;
  const current = item.last;
  const isRecord = Boolean(
    current &&
      (!previousBest || (current.average ?? 0) > (previousBest.average ?? 0)),
  );
  state.finishCompare = {
    previousBest,
    best: item.best,
    current,
    isRecord,
    delta:
      previousBest && previousBest.average != null && current?.average != null
        ? Math.round((current.average - previousBest.average) * 10) / 10
        : null,
    attempts: item.attempts.length,
  };
  persistSavedVideos();
}

function saveCurrentVideo() {
  if (!state.transcript?.videoId) return;
  const videoId = state.transcript.videoId;
  let item = savedVideo(videoId);
  if (!item) {
    item = {
      videoId,
      title: state.transcript.title || videoId,
      author: state.transcript.author || '',
      trackKey: state.trackKey || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      attempts: [],
      best: null,
      last: null,
      lineBest: {},
      lineCount: 0,
      settings: {
        mode: state.settings.mode,
        intervalSec: state.settings.intervalSec,
        speed: state.settings.speed,
        snap: state.settings.snap,
      },
    };
    state.savedVideos.items.unshift(item);
    if (state.savedVideos.items.length > SAVED_LIMIT) {
      state.savedVideos.items.length = SAVED_LIMIT;
    }
  }
  if (!state.finishRecorded) {
    if (state.finishedEarly || state.attemptPartial) {
      updateSavedLineBest(item);
    } else {
      const attempt = recordSavedAttempt(item);
      state.finishRecorded = Boolean(attempt);
      state.finishCompare = {
        previousBest: null,
        best: item.best,
        current: attempt || item.last,
        isRecord: true,
        delta: null,
        attempts: item.attempts.length,
      };
    }
  }
  persistSavedVideos();
  renderPanel();
  toast(
    state.finishedEarly || state.attemptPartial
      ? 'Vídeo salvo. O progresso por trecho foi guardado.'
      : `Vídeo salvo. Recorde: ${
          item.best?.average != null ? `${Math.round(item.best.average)}%` : '—'
        }.`,
  );
}

async function removeSavedVideo(videoId) {
  const item = savedVideo(videoId);
  if (!item) return;
  const ok = await openConfirmDialog({
    title: 'Remover vídeo salvo?',
    message: `“${item.title || item.videoId}” sai da lista e o histórico de tentativas é apagado.`,
    detail: 'O progresso geral e as estatísticas continuam.',
    tag: 'vídeo',
    tone: 'danger',
    confirmLabel: 'Remover',
  });
  if (!ok) return;
  state.savedVideos.items = savedVideoItems().filter((entry) => entry.videoId !== videoId);
  persistSavedVideos();
  toast('Vídeo removido dos salvos.');
}

async function startVideoById({ videoId, trackKey = null, settings = null }) {
  const clean = String(videoId || '').trim();
  if (!clean || state.sessionStarting) return;
  state.settings = normalizeSettings(settings ? { ...state.settings, ...settings } : state.settings);
  persistSettings();
  applySettingsToForm();
  ensureLoadMode();
  const input = $('#video-url');
  if (input) input.value = clean;
  const ready = await fetchAndPrepare({ input: clean, track: trackKey || null });
  if (!ready) return;
  startSessionFromSetup();
}

async function startSavedVideo(videoId) {
  const item = savedVideo(videoId);
  if (!item) return;
  await startVideoById({
    videoId: item.videoId,
    trackKey: item.trackKey,
    settings: item.settings,
  });
}

async function retryCurrentVideo() {
  const videoId = state.transcript?.videoId;
  if (!videoId) return;
  const item = savedVideo(videoId);
  await startVideoById({
    videoId,
    trackKey: state.trackKey || item?.trackKey || null,
    settings: item?.settings || { ...state.settings, mode: state.settings.mode },
  });
}

function clearLineReviewTimer() {
  if (!state.lineReviewTimer) return;
  window.clearInterval(state.lineReviewTimer);
  state.lineReviewTimer = null;
}

async function startShadowingLine(line) {
  if (!line || !state.playerReady) return;
  const granted =
    state.shadow.live.micPermission === 'granted'
      ? true
      : await ensureLiveMicPermission({ prompt: true });
  if (!granted) {
    toast(micPermissionMessage(), 'warn');
    return;
  }
  state.lineReview = null;
  clearLineReviewTimer();
  state.player?.pause();
  state.attemptPartial = true;
  state.startInfo = { ...(state.startInfo || {}), startMs: line.startMs };
  startLiveShadowing(line.startMs, { startPaused: true });
}

function openLineReview(key) {
  const line = reviewLinesForFinish().find((entry) => entry.key === String(key));
  if (!line) return;
  if (state.settings.mode === 'shadowing') {
    void startShadowingLine(line);
    return;
  }
  state.lineReview = {
    ...line,
    active: true,
    scrollY: window.scrollY,
  };
  renderPanel();
  updateTransport();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  playLineReview();
}

function closeLineReview() {
  const review = state.lineReview;
  if (!review) return;
  if (state.clipReview) {
    state.lineReview = null;
    state.clipReview = null;
    clearLineReviewTimer();
    state.player?.pause();
    exitSession();
    return;
  }
  const scrollY = review.scrollY || 0;
  state.lineReview = null;
  clearLineReviewTimer();
  state.player?.pause();
  renderPanel();
  updateTransport();
  window.scrollTo({ top: scrollY, behavior: 'smooth' });
}

function playLineReview({ slow = false } = {}) {
  const review = state.lineReview;
  if (!review || !state.playerReady) return;
  const endMs = Math.max(review.endMs || 0, review.startMs + 400);
  const rate = slow ? 0.75 : 1;
  state.player.setRate(rate);
  state.player.seekAndPlay((review.startMs || 0) / 1000);
  setText('#now-label', slow ? 'Ouvindo a linha devagar' : 'Ouvindo a linha');
  clearLineReviewTimer();
  state.lineReviewTimer = window.setInterval(() => {
    if (!state.lineReview?.active) {
      clearLineReviewTimer();
      return;
    }
    const time = (state.player?.time() || 0) * 1000;
    if (time >= endMs + 120) {
      state.player?.pause();
      clearLineReviewTimer();
    }
  }, 150);
}

function redoLineReview() {
  const review = state.lineReview;
  if (!review || !state.playerReady) return;
  if (state.settings.mode === 'shadowing') return;
  const record = (state.history || []).find(
    (item) => Math.round(Number(item.startMs) || 0) === Math.round(Number(review.startMs) || 0),
  );
  const endMs = review.endMs;
  const startMs = review.startMs;
  state.lineReview = null;
  state.clipReview = null;
  clearLineReviewTimer();
  state.player.pause();
  state.attemptPartial = true;
  if (record && Number.isFinite(record.index)) state.segment.index = record.index;
  renderPanel();
  updateTransport();
  beginSegment(startMs, { endMs });
}

async function practiceLineReview() {
  const review = state.lineReview;
  if (!review) return;
  const granted = await ensureLiveMicPermission({ prompt: true });
  if (!granted) {
    toast(micPermissionMessage(), 'warn');
    return;
  }
  const startMs = Math.max(0, Number(review.startMs) || 0);
  state.lineReview = null;
  clearLineReviewTimer();
  state.startInfo = { ...(state.startInfo || {}), startMs };
  state.attemptPartial = true;
  startLiveShadowing(startMs);
  toast('Praticando a partir desta linha.', '');
}

function finishExercise() {
  if (!state.transcript) return;
  if (state.phase === 'done') return;
  if (state.settings.mode === 'roleplay') {
    stopRoleplayListening();
    state.roleplay = emptyRoleplay();
    exitSession({ confirm: false });
    toast('Roleplay encerrado.', '');
    return;
  }
  if (state.shadow.live.active) finishLiveShadowing({ early: true });
  else finishSession({ early: true });
  $('#settings-dialog')?.close();
}

function finishSession({ early = false } = {}) {
  if (state.replayActive) stopListeningReplay({ pause: true });
  state.finishedEarly = early;
  stopSmartSession({ silent: true });
  stopTick();
  stopLiveShadowing({ silent: true });
  stopRecording({ silent: true, discard: true });
  state.player?.pause();
  state.phase = 'done';
  state.endedVideo = true;
  state.sessionEndedAt = state.sessionEndedAt || Date.now();
  prepareFinishReview();
  renderPanel();
  updateTransport();
  updateMetrics();
  renderHistorySection();
  setText('#now-label', 'Sessão concluída');
  saveStored();
}

function replaySegment({ slow = false } = {}) {
  if (!state.transcript || !state.playerReady) return;
  if (state.replayActive) return;
  const rate = slow ? Math.min(0.75, Number(state.settings.speed) || 1) : state.settings.speed;
  if (state.phase === 'idle') {
    beginSegment(state.startInfo.startMs);
    return;
  }
  if (state.phase === 'shadowing') {
    toast('No shadowing ao vivo o vídeo segue contínuo. Use “Começar do início” para recomeçar.', 'warn');
    return;
  }
  if (state.phase === 'paused') {
    state.autoSkip = 0;
    state.player.setRate(rate);
    state.player.seekAndPlay(state.segment.startMs / 1000);
    state.phase = 'playing';
    state.lastTime = -1;
    state.lastProgressAt = performance.now();
    state.startedAt = performance.now();
    markSeek(state.segment.startMs);
    startTick();
    renderPanel();
    updateTransport();
    if (slow) toast(`Trecho em ${String(rate).replace('.', ',')}×.`, '');
    return;
  }
  if (state.phase === 'playing') {
    state.player.seekAndPlay(state.segment.startMs / 1000);
    state.lastTime = -1;
    state.startedAt = performance.now();
    markSeek(state.segment.startMs);
    return;
  }
  if (!state.segment.cutMs) return;
  if (slow) toast(`Trecho em ${String(rate).replace('.', ',')}×.`, '');
  startListeningReplay({ slow });
}

function resumeSegment() {
  if (!state.transcript || !state.playerReady) return;
  if (state.phase === 'paused') {
    state.autoSkip = 0;
    beginSegment(state.segment.startMs, { keepAnswer: true });
    if (state.answer.trim()) focusAnswer();
    return;
  }
  if (state.phase === 'answering' || state.phase === 'reviewing') {
    replaySegment();
    return;
  }
  if (state.phase === 'idle') {
    beginSegment(state.startInfo.startMs);
  }
}

// ------------------------------------------------------------------ roleplay

function emptyRoleplay() {
  return {
    prompt: null,
    fromMs: 0,
    reply: '',
    local: null,
    coach: null,
    status: 'idle',
    error: '',
    listening: false,
    replaying: false,
    replayUntil: 0,
  };
}

function startRoleplay(startMs) {
  if (!state.transcript || !state.playerReady) return;
  if (state.replayActive) stopListeningReplay({ pause: true });
  stopRoleplayListening();
  stopTick();
  const duration = state.transcript.durationMs || 0;
  const safeStart = clamp(startMs, 0, Math.max(0, duration - 100));
  state.segment.index = 0;
  state.segment.startMs = safeStart;
  state.segment.cutMs = safeStart;
  state.segment.cutTargetMs = duration || Number.POSITIVE_INFINITY;
  state.segment.reference = null;
  state.segment.cloze = null;
  state.segment.clozeAnswers = {};
  state.roleplay = emptyRoleplay();
  state.phase = 'playing';
  state.result = null;
  state.answer = '';
  state.attempts = 0;
  state.endedVideo = false;
  state.lastTime = -1;
  state.lastProgressAt = performance.now();
  state.startedAt = performance.now();
  state.stallNotified = false;
  markSeek(safeStart);
  state.player.setRate(state.settings.speed);
  state.player.seekAndPlay(safeStart / 1000);
  startTick();
  renderPanel();
  updateTransport();
  updateMetrics();
  updatePlayIcon();
  setText('#now-label', 'Roleplay — pause quando quiser responder');
  saveStored();
}

function focusRoleplayAnswer() {
  window.setTimeout(() => {
    const textarea = $('#roleplay-answer');
    if (!textarea || document.activeElement === textarea) return;
    textarea.focus({ preventScroll: true });
    const length = textarea.value.length;
    try {
      textarea.setSelectionRange(length, length);
    } catch {
      // Ignore.
    }
  }, 90);
}

function enterRoleplayAsk() {
  if (state.settings.mode !== 'roleplay' || !state.transcript || !state.playerReady) return;
  if (state.phase === 'roleplay-ask' || state.phase === 'roleplay-review') return;
  const fromMs = Math.round(Math.max(0, state.player.time()) * 1000);
  const prompt = buildRoleplayPrompt(state.transcript.words, fromMs + 250);
  if (!prompt) {
    toast('Ainda não há fala suficiente para responder. Continue o vídeo.', 'warn');
    return;
  }
  stopRoleplayListening();
  stopTick();
  state.selfPause = true;
  state.player.pause();
  window.setTimeout(() => {
    state.selfPause = false;
  }, 320);
  state.roleplay = {
    ...emptyRoleplay(),
    prompt,
    fromMs,
    answerMode: state.answerMode,
  };
  state.segment.startMs = fromMs;
  state.segment.cutMs = fromMs;
  state.phase = 'roleplay-ask';
  setText('#now-label', 'Roleplay — responda ao que foi dito');
  renderPanel();
  updateTransport();
  updatePlayIcon();
  if (state.answerMode === 'voice') {
    startRoleplayListening();
  } else {
    focusRoleplayAnswer();
  }
}

function stopRoleplayPromptReplay() {
  if (!state.roleplay?.replaying) return;
  state.roleplay.replaying = false;
  clearPaint('roleplayWord');
  stopTick();
  state.selfPause = true;
  state.player?.pause();
  window.setTimeout(() => {
    state.selfPause = false;
  }, 300);
}

function replayRoleplayPrompt() {
  const prompt = state.roleplay?.prompt;
  if (!prompt || !state.playerReady) return;
  if (state.roleplay.replaying) {
    stopRoleplayPromptReplay();
    updateTransport();
    return;
  }
  stopRoleplayListening();
  state.roleplay.replaying = true;
  state.roleplay.replayUntil = prompt.endMs + 140;
  state.player.setRate(state.settings.speed);
  markSeek(prompt.startMs);
  state.player.seekAndPlay(prompt.startMs / 1000);
  state.lastTime = -1;
  state.lastUiUpdate = 0;
  state.startedAt = performance.now();
  startTick();
  updateTransport();
}

function resumeRoleplay({ fromMs } = {}) {
  if (!state.transcript || !state.playerReady) return;
  const at = Number.isFinite(fromMs)
    ? fromMs
    : Number(state.roleplay.fromMs) || state.segment.startMs;
  stopRoleplayListening();
  stopRoleplayPromptReplay();
  const duration = state.transcript.durationMs || 0;
  if (duration > 0 && at >= duration - 300) {
    finishRoleplay();
    return;
  }
  state.roleplay = emptyRoleplay();
  state.phase = 'playing';
  state.segment.startMs = at;
  state.segment.cutMs = at;
  state.lastTime = -1;
  state.lastProgressAt = performance.now();
  state.startedAt = performance.now();
  state.stallNotified = false;
  markSeek(at);
  state.player.setRate(state.settings.speed);
  state.player.seekAndPlay(at / 1000);
  startTick();
  renderPanel();
  updateTransport();
  updatePlayIcon();
  setText('#now-label', 'Roleplay — pause quando quiser responder');
}

function finishRoleplay() {
  stopRoleplayListening();
  stopRoleplayPromptReplay();
  state.roleplay = emptyRoleplay();
  exitSession({ confirm: false });
  toast('Roleplay encerrado.', '');
}

function retryRoleplay() {
  if (state.settings.mode !== 'roleplay' || !state.roleplay.prompt) return;
  stopRoleplayListening();
  stopRoleplayPromptReplay();
  state.roleplay.reply = '';
  state.roleplay.local = null;
  state.roleplay.coach = null;
  state.roleplay.error = '';
  state.roleplay.status = 'idle';
  state.phase = 'roleplay-ask';
  renderPanel();
  updateTransport();
  if (state.roleplay.answerMode === 'voice') {
    startRoleplayListening();
  } else {
    focusRoleplayAnswer();
  }
}

function roleplaySpeechCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function syncRoleplayMic() {
  const listening = Boolean(state.roleplay?.listening);
  const reply = String(state.roleplay?.reply || '').trim();
  const stage = $('#roleplay-voice');
  if (stage) {
    stage.classList.toggle('is-listening', listening);
    stage.classList.toggle('has-text', Boolean(reply));
  }
  const button = $('#roleplay-mic');
  if (button) {
    button.setAttribute('aria-pressed', String(listening));
    button.setAttribute('aria-label', listening ? 'Parar de ouvir' : 'Falar resposta');
    button.title = listening ? 'Parar de ouvir' : 'Falar resposta';
  }
  const status = $('#roleplay-voice-status');
  if (status) {
    status.textContent = listening
      ? 'Ouvindo… fale normalmente.'
      : reply
        ? 'Ouvi isso. Pode enviar ou falar de novo.'
        : 'Toque no microfone e fale sua resposta.';
  }
  const send = $('#panel-content [data-action="roleplay-submit"]');
  if (send) {
    const disabled = !reply && state.roleplay?.answerMode === 'voice';
    send.disabled = disabled;
    if (disabled) send.setAttribute('aria-disabled', 'true');
    else send.removeAttribute('aria-disabled');
  }
}

function stopRoleplayListening() {
  state.roleplay.listening = false;
  try {
    state.roleplayRecognition?.stop();
  } catch {
    // Ignore.
  }
  state.roleplayRecognition = null;
  syncRoleplayMic();
}

function startRoleplayListening() {
  if (state.settings.mode !== 'roleplay' || state.phase !== 'roleplay-ask') return;
  if (state.roleplay.listening) {
    stopRoleplayListening();
    return;
  }
  const Recognition = roleplaySpeechCtor();
  if (!Recognition) {
    toast('Reconhecimento de fala indisponível neste navegador; use o campo de texto.', 'warn');
    state.answerMode = 'type';
    if (state.roleplay) state.roleplay.answerMode = 'type';
    renderPanel();
    focusRoleplayAnswer();
    return;
  }
  stopRoleplayPromptReplay();
  const recognition = new Recognition();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onresult = (event) => {
    let text = '';
    for (let index = 0; index < event.results.length; index += 1) {
      text += `${event.results[index][0]?.transcript || ''} `;
    }
    const value = cleanText(text, 600);
    state.roleplay.reply = value;
    const textarea = $('#roleplay-answer');
    if (textarea) textarea.value = value;
    const transcript = $('#roleplay-transcript');
    if (transcript) {
      transcript.textContent = value || 'Sua fala aparece aqui.';
      transcript.classList.toggle('is-empty', !value);
    }
    syncRoleplayMic();
  };
  recognition.onerror = (event) => {
    state.roleplay.listening = false;
    state.roleplayRecognition = null;
    syncRoleplayMic();
    if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
      toast('Permissão do microfone negada; digite sua resposta.', 'warn');
    } else if (event?.error && event.error !== 'no-speech' && event.error !== 'aborted') {
      toast('Não consegui ouvir agora; você pode digitar a resposta.', 'warn');
    }
  };
  recognition.onend = () => {
    state.roleplay.listening = false;
    state.roleplayRecognition = null;
    syncRoleplayMic();
  };
  state.roleplayRecognition = recognition;
  state.roleplay.listening = true;
  try {
    recognition.start();
  } catch {
    state.roleplay.listening = false;
    state.roleplayRecognition = null;
  }
  syncRoleplayMic();
}

function coachErrorMessage(code, status) {
  if (code === 'no-key') {
    return 'O servidor está sem chave de IA. Defina ECHO_AI_KEY e reinicie para ativar a correção.';
  }
  if (code === 'rate-limited') {
    return 'Muitas correções em pouco tempo. Tente de novo em instantes.';
  }
  if (code === 'timeout') return 'A IA demorou demais para responder. Tente de novo.';
  if (code === 'auth') return 'A chave da IA foi recusada. Confira ECHO_AI_KEY.';
  if (code === 'bad-json' || code === 'bad-shape' || code === 'empty') {
    return 'A IA devolveu uma resposta que não consegui ler. Tente de novo.';
  }
  const suffix = code ? ` (${code})` : status ? ` (${status})` : '';
  return `A IA não respondeu agora${suffix}. Sua resposta e a conferência local continuam aqui.`;
}

async function requestCoach(reply) {
  const turn = state.roleplay;
  const prompt = turn.prompt;
  if (!prompt) return;
  try {
    const response = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ line: prompt.text, reply }),
    });
    const data = await response.json().catch(() => null);
    if (state.roleplay !== turn || state.phase !== 'roleplay-review') return;
    if (response.ok && data?.ok) {
      const feedback = normalizeCoachFeedback(data.feedback);
      if (feedback) {
        turn.coach = feedback;
        turn.status = 'done';
        if (!turn.profileCoach) {
          recordCoachFocus(state.profile, {
            focus: feedback.focus,
            verdict: feedback.verdict,
          });
          turn.profileCoach = true;
          saveProfile();
        }
      } else {
        turn.status = 'error';
        turn.error = 'A IA devolveu uma correção vazia. Tente de novo.';
      }
    } else {
      if (data?.code === 'no-key') state.ai.enabled = false;
      turn.status = 'error';
      turn.error = coachErrorMessage(data?.code, response.status);
    }
  } catch {
    if (state.roleplay !== turn || state.phase !== 'roleplay-review') return;
    turn.status = 'error';
    turn.error = 'Não consegui falar com a IA agora. Confira a resposta local e tente de novo.';
  }
  if (state.roleplay === turn && state.phase === 'roleplay-review') renderPanel();
}

function submitRoleplay() {
  if (state.settings.mode !== 'roleplay' || !state.roleplay.prompt) return;
  const textarea = $('#roleplay-answer');
  const reply = cleanText(textarea?.value ?? state.roleplay.reply, 600);
  if (!reply) {
    toast(
      state.roleplay.answerMode === 'voice'
        ? 'Fale sua resposta antes de enviar.'
        : 'Escreva ou fale sua resposta antes de enviar.',
      'warn',
    );
    textarea?.focus();
    return;
  }
  stopRoleplayListening();
  stopRoleplayPromptReplay();
  state.roleplay.reply = reply;
  state.roleplay.local = roleplayLocalFeedback(state.roleplay.prompt.text, reply);
  state.roleplay.profileCoach = false;
  recordRoleplayTurn(state.profile);
  saveProfile();
  state.roleplay.coach = null;
  state.roleplay.error = '';
  state.roleplay.status = state.ai.enabled ? 'loading' : 'off';
  state.phase = 'roleplay-review';
  renderPanel();
  updateTransport();
  if (state.ai.enabled) void requestCoach(reply);
}

async function loadAiStatus() {
  try {
    const response = await fetch('/api/ai', { headers: { accept: 'application/json' } });
    if (!response.ok) return;
    const data = await response.json();
    state.ai = {
      enabled: Boolean(data?.enabled),
      provider: String(data?.provider || ''),
      model: String(data?.model || ''),
    };
    if (
      state.settings.mode === 'roleplay' &&
      (state.phase === 'roleplay-ask' || state.phase === 'roleplay-review')
    ) {
      renderPanel();
    }
  } catch {
    // Static hosting: no local API, local feedback only.
  }
}

function togglePlay() {
  if (!state.transcript) return;
  if (state.phase === 'roleplay-ask' || state.phase === 'roleplay-review') return;
  if (state.settings.mode === 'roleplay' && state.phase === 'playing') {
    enterRoleplayAsk();
    return;
  }
  if (state.shadow.live?.guided?.active) {
    toast('O roteiro guiado controla o player. Saia do roteiro para usar o play.', 'warn');
    return;
  }
  if (state.replayActive) {
    stopListeningReplay({ announce: true });
    return;
  }
  if (state.phase === 'shadowing') {
    if (state.shadow.live.ending) return;
    if (state.player?.state() === PlayerState.PLAYING) {
      pausePlayback();
      return;
    }
    const wasStartPaused = Boolean(state.shadow.live.startPaused);
    state.shadow.live.paused = false;
    state.shadow.live.startPaused = false;
    maybeAutoStartMic();
    if (state.shadow.live.guided?.active) {
      const line = currentLiveLine();
      state.shadow.live.guided.playing = true;
      if (line) state.shadow.live.guided.stopAtMs = line.endMs;
    }
    state.startedAt = performance.now();
    state.lastUiUpdate = 0;
    const startLine = wasStartPaused ? currentLiveLine() : null;
    if (startLine) {
      state.player.setRate(state.settings.speed);
      markSeek(startLine.startMs);
      state.player.seekAndPlay(startLine.startMs / 1000);
    } else {
      state.player.play();
    }
    startTick();
    updateLiveDom();
    updatePlayIcon();
    updateTransport();
    setText('#now-label', 'Shadowing ao vivo — fale junto');
    return;
  }
  if (state.phase === 'playing') {
    pausePlayback();
    return;
  }
  if (state.phase === 'paused' || state.phase === 'idle') {
    resumeSegment();
    return;
  }
  if (state.phase === 'answering' || state.phase === 'reviewing') {
    replaySegment();
  }
}

function pausePlayback() {
  if (!state.playerReady) return;
  if (state.settings.mode === 'roleplay' && state.phase === 'playing') {
    enterRoleplayAsk();
    return;
  }
  if (state.replayActive) {
    stopListeningReplay({ announce: true });
    return;
  }
  stopTick();
  state.player.pause();
  state.selfPause = true;
  window.setTimeout(() => {
    state.selfPause = false;
  }, 300);
  if (state.phase === 'shadowing') {
    state.shadow.live.paused = true;
    if (state.shadow.live.guided?.active) state.shadow.live.guided.playing = false;
    updateLiveDom();
    updateTransport();
    setText(
      '#now-label',
      state.shadow.live.guided?.active ? 'Roteiro guiado — pausado' : 'Pausado',
    );
    return;
  }
  if (state.phase === 'playing' || state.phase === 'paused') {
    state.phase = 'paused';
    state.pausedReason = 'manual';
    renderPanel();
    updateTransport();
    setText('#now-label', 'Pausado');
  }
}

function updatePlayIcon() {
  const button = $('#play-toggle');
  if (!button) return;
  const playing =
    state.replayActive ||
    state.phase === 'playing' ||
    (state.phase === 'shadowing' && state.player?.state() === PlayerState.PLAYING);
  const playIcon = $('.icon-play', button);
  const pauseIcon = $('.icon-pause', button);
  if (playIcon) playIcon.hidden = playing;
  if (pauseIcon) pauseIcon.hidden = !playing;
  button.setAttribute('aria-label', playing ? 'Pausar' : 'Reproduzir');
}

function updateTransport(time = null) {
  if (!state.transcript) return;
  const current = time === null ? (state.player?.time() || 0) : time;
  const duration = state.player?.duration() || state.transcript.durationMs / 1000 || 0;
  const start = state.segment.startMs;
  const end = state.segment.cutMs || state.segment.cutTargetMs || start;
  setText('#time-current', formatClock(current));
  setText('#time-total', formatClock(duration));
  const progress = duration ? clamp((current / duration) * 100, 0, 100) : 0;
  const fill = $('#progress-fill');
  if (fill) fill.style.width = `${progress}%`;
  const segment = $('#progress-segment');
  if (segment && duration) {
    const left = clamp((start / 1000 / duration) * 100, 0, 100);
    const width = clamp((Math.max(0, end - start) / 1000 / duration) * 100, 0.15, 100 - left);
    segment.style.left = `${left}%`;
    segment.style.width = `${width}%`;
  }
  setText(
    '#segment-range',
    `${formatClock(start / 1000)}–${formatClock(Math.max(start, end) / 1000)}`,
  );
  const live =
    state.replayActive ||
    state.phase === 'playing' ||
    (state.phase === 'shadowing' && state.player?.state() === PlayerState.PLAYING);
  const now = $('#now-label')?.parentElement;
  if (now) now.classList.toggle('is-live', live);
  updatePlayIcon();
}

function updateMetrics() {
  const average = averageAccuracy();
  setText('#metric-average', average === null ? '—' : `${Math.round(average)}%`);
  setText('#metric-count', String(state.history.length));
  setText('#metric-streak', String(state.streak));
  const modeChip = $('#mode-label');
  setText('#mode-label', modeLabel());
  if (modeChip) modeChip.className = `tag ${modeTagClass()}`;
}

function animateScore(target) {
  const value = Math.max(0, Math.min(100, Math.round(Number(target) || 0)));
  const score = $('#panel-content .score-value');
  if (!score || !score.firstChild) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const node = score.firstChild;
  const duration = 520;
  const start = performance.now();
  const run = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    node.nodeValue = String(Math.round(value * eased));
    if (progress < 1) window.requestAnimationFrame(run);
    else node.nodeValue = String(value);
  };
  node.nodeValue = '0';
  window.requestAnimationFrame(run);
}

function renderPanel() {
  const host = $('#panel-content');
  if (!host) return;
  if (state.voiceTry.active && state.phase !== 'reviewing') {
    stopVoiceTry({ silent: true });
  }
  host.innerHTML = renderPanelHtml({
    phase: state.phase,
    pausedReason: state.pausedReason,
    mode: state.settings.mode,
    segmentIndex: state.segment.index,
    startMs: state.segment.startMs,
    cutMs: state.segment.cutMs || state.segment.cutTargetMs,
    reference: state.segment.reference,
    cloze: state.segment.cloze,
    clozeAnswers: state.segment.clozeAnswers,
    answer: state.answer,
    result: state.result,
    intervalSec: state.settings.intervalSec,
    attempts: state.attempts,
    ended: state.endedVideo,
    error: state.playerError,
    live: state.shadow.live,
    pendingWords: state.pendingWords,
    pendingKeys: state.pendingWordKeys,
    queued: state.pendingWordKeys,
    voiceTry: state.voiceTry,
    clipSaved: currentClipSaved(),
    clipReview: state.clipReview,
    roleplay: state.roleplay,
    aiEnabled: Boolean(state.ai?.enabled),
    decks: state.anki?.decks || [],
    finishDeckDone: state.finishDeckDone,
    finishDeckName: state.finishDeckName,
    selectedDeckId: state.ankiDeckId,
    sessionSummary: state.phase === 'done' ? buildSessionSummary() : null,
    finishLines: state.phase === 'done' ? reviewLinesForFinish() : [],
    finishFilter: state.finishFilter,
    finishLimit: state.finishLimit,
    finishCompare: state.finishCompare,
    finishLineDeltas: state.finishLineDeltas,
    savedVideo: Boolean(
      state.transcript?.videoId && savedVideo(state.transcript.videoId),
    ),
    savedBest: state.transcript?.videoId
      ? savedVideo(state.transcript.videoId)?.best?.average ?? null
      : null,
    attemptPartial: state.attemptPartial,
    lineReview: state.lineReview,
    contributionSeries:
      state.phase === 'done' ? summarizeStats(state.stats, { days: 84 }).series : [],
    statsStreak:
      state.phase === 'done' ? summarizeStats(state.stats, { days: 84 }).streak : 0,
    shadow: {
      ...state.shadow,
      recording: state.recording,
      audioUrl: state.shadow.audioUrl,
    },
  });
  const guided = Boolean(state.shadow.live?.guided?.active);
  const roleplayMode = state.settings.mode === 'roleplay';
  for (const element of $$('#play-toggle, #speed-select')) {
    element.disabled = guided;
  }
  for (const element of $$('.stage [data-action="replay"], .stage [data-action="skip"]')) {
    element.disabled = guided || roleplayMode;
  }
  enhanceAllSelects(host);
  refreshCustomSelects();
  updateAnswerCount();
  updatePlayIcon();
  if (state.phase === 'reviewing' && state.result) animateScore(state.result.accuracy);
  document
    .querySelector('#session-view')
    ?.classList.toggle('is-live-shadowing', Boolean(state.shadow.live.active));
  document
    .querySelector('#session-view')
    ?.classList.toggle('is-done', state.phase === 'done');
  document
    .querySelector('#session-view')
    ?.classList.toggle('is-line-review', Boolean(state.lineReview?.active));
  if (
    state.phase === 'reviewing' &&
    !state.recording &&
    !document.hidden &&
    state.segment.reference?.text
  ) {
    prefetchSpeech(state.segment.reference.text, { rate: 0.9 });
  }
  announcePhase();
}

function announcePhase() {
  const live = $('#phase-live');
  if (!live) return;
  let message = '';
  switch (state.phase) {
    case 'idle':
      message = 'Pronto para começar.';
      break;
    case 'playing':
      message = `O vídeo está tocando. Pode escrever. A pausa automática acontece em ${state.settings.intervalSec} segundos.`;
      break;
    case 'paused':
      message = state.pausedReason === 'restore' ? 'Sessão salva. Retome o trecho.' : 'Sessão pausada.';
      break;
    case 'answering':
      message =
        state.settings.mode === 'cloze'
          ? 'Sua vez. Complete a linha e aperte Enter para corrigir.'
          : 'Sua vez. Escreva o que você ouviu e aperte Enter para enviar.';
      break;
    case 'reviewing':
      message = state.result
        ? `Correção: ${Math.round(state.result.accuracy)} por cento, ${state.result.correct} de ${state.result.total} palavras.`
        : 'Correção concluída.';
      break;
    case 'shadowing':
      message = 'Shadowing ao vivo. O vídeo continua; fale junto e acompanhe a correção.';
      break;
    case 'roleplay-ask':
      message = 'Sua vez de responder ao que foi dito no vídeo.';
      break;
    case 'roleplay-review':
      message = 'Resposta enviada. Veja a correção e continue quando quiser.';
      break;
    case 'done':
      message = 'Sessão concluída.';
      break;
    case 'error':
      message = state.playerError?.title || 'Ocorreu um erro.';
      break;
    default:
      message = '';
  }
  live.textContent = message;
}

function renderHistorySection() {
  const list = $('#history-list');
  const count = $('#history-count');
  const summary = $('#history-summary');
  if (!list) return;
  const total = state.history.length;
  list.innerHTML = renderHistory(state.history);
  if (count) {
    const next = String(total);
    const changed = count.textContent !== next;
    count.textContent = next;
    count.hidden = total === 0;
    if (total > 0 && changed) {
      count.classList.remove('is-pop');
      void count.offsetWidth;
      count.classList.add('is-pop');
    }
  }
  if (summary) {
    summary.textContent =
      total === 0
        ? 'Nenhum trecho corrigido ainda.'
        : `${total} trecho${total === 1 ? '' : 's'} corrigido${total === 1 ? '' : 's'}`;
  }
}

function focusAnswer() {
  window.requestAnimationFrame(() => {
    if (state.settings.mode === 'cloze') {
      const first = $('#cloze-line [data-cloze-start]');
      if (first) {
        first.focus();
        const length = first.value.length;
        try {
          first.setSelectionRange(length, length);
        } catch {
          // Ignore.
        }
      }
      return;
    }
    const textarea = $('#answer-input');
    if (!textarea) return;
    if (document.activeElement === textarea) return;
    textarea.focus();
    const length = textarea.value.length;
    try {
      textarea.setSelectionRange(length, length);
    } catch {
      // Ignore.
    }
  });
}

function captureClozeAnswers() {
  const answers = {};
  for (const input of $$('#cloze-line [data-cloze-start]')) {
    answers[input.dataset.clozeStart] = input.value;
  }
  return answers;
}

function readClozeAnswers() {
  const answers = captureClozeAnswers();
  state.segment.clozeAnswers = { ...state.segment.clozeAnswers, ...answers };
  return state.segment.clozeAnswers;
}

function updateAnswerCount() {
  const counter = $('#answer-count');
  if (!counter) return;
  let label;
  if (state.settings.mode === 'cloze') {
    const inputs = $$('#cloze-line [data-cloze-start]');
    const total = state.segment.cloze?.hiddenCount || inputs.length;
    const filled = inputs.filter((input) => input.value.trim()).length;
    label = `${filled} de ${total} lacuna${total === 1 ? '' : 's'}`;
  } else {
    const textarea = $('#answer-input');
    if (!textarea) return;
    const words = textarea.value.trim() ? textarea.value.trim().split(/\s+/).length : 0;
    label = `${words} palavra${words === 1 ? '' : 's'}`;
  }
  if (counter.textContent !== label) {
    counter.textContent = label;
    counter.classList.remove('is-bump');
    void counter.offsetWidth;
    counter.classList.add('is-bump');
  }
}

// -------------------------------------------------------------- shadow mode

function liveEffectiveMs() {
  if (!state.playerReady) return 0;
  return Math.max(0, state.player.time() * 1000 - state.shadow.live.delayMs);
}

function currentLiveLine() {
  const live = state.shadow.live;
  return live.lines[live.lineIndex] || null;
}

async function queryMicPermission() {
  try {
    if (!navigator.permissions?.query) return 'unknown';
    const status = await navigator.permissions.query({ name: 'microphone' });
    return status?.state || 'unknown';
  } catch {
    return 'unknown';
  }
}

/**
 * Ask for the microphone before the session starts. getUserMedia is used
 * because SpeechRecognition itself can only prompt after start(), which would
 * be after the video is already playing.
 */
async function ensureLiveMicPermission({ prompt = true } = {}) {
  const live = state.shadow.live;
  if (!live.supported) {
    live.micPermission = 'unsupported';
    return false;
  }
  if (live.micPermission === 'granted') return true;
  if (live.micPermission === 'denied' && !prompt) return false;

  const status = await queryMicPermission();
  if (status === 'granted') {
    live.micPermission = 'granted';
    return true;
  }
  if (status === 'denied') {
    live.micPermission = 'denied';
    return false;
  }
  if (!prompt) return false;

  try {
    const request = navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const outcome = await Promise.race([
      request
        .then((stream) => {
          for (const track of stream.getTracks()) track.stop();
          return 'granted';
        })
        .catch((error) => error?.name || 'error'),
      new Promise((resolve) => {
        window.setTimeout(() => resolve('timeout'), 8000);
      }),
    ]);
    if (outcome === 'granted') {
      live.micPermission = 'granted';
      return true;
    }
    if (outcome === 'timeout') {
      live.micPermission = 'error';
      return false;
    }
    live.micPermission =
      outcome === 'NotAllowedError' || outcome === 'SecurityError' ? 'denied' : 'error';
    return false;
  } catch (error) {
    live.micPermission =
      error?.name === 'NotAllowedError' || error?.name === 'SecurityError' ? 'denied' : 'error';
    return false;
  }
}

async function probeSpeechSupport() {
  const live = state.shadow.live;
  if (!live.supported) return;
  const probe = await probeLiveSpeech(live.lang);
  live.deviceStatus = probe.onDevice;
}

function canUseOnDeviceSpeech() {
  const live = state.shadow.live;
  return live.supported && live.deviceStatus === 'available';
}

function canInstallOnDeviceSpeech() {
  const live = state.shadow.live;
  return (
    live.supported &&
    (live.deviceStatus === 'downloadable' || live.deviceStatus === 'downloading')
  );
}

function micPermissionMessage() {
  const permission = state.shadow.live.micPermission;
  if (permission === 'denied') {
    return 'Permissão do microfone negada. O shadowing só começa depois que você liberar o microfone no navegador.';
  }
  if (permission === 'unsupported') {
    return 'Reconhecimento ao vivo indisponível neste navegador. O shadowing precisa do microfone; use Chrome ou Edge.';
  }
  return 'Não consegui abrir o microfone. O shadowing só começa quando um microfone for reconhecido.';
}

function browserSpeechHint() {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  if (navigator.brave) {
    return 'O Brave não oferece o serviço de fala do Chrome. Abra no Chrome ou Edge, ou use a gravação local.';
  }
  if (/Electron/i.test(ua)) {
    return 'Este navegador embutido não oferece reconhecimento de fala. Abra no Chrome ou Edge, ou use a gravação local.';
  }
  if (/Firefox/i.test(ua)) {
    return 'O Firefox não oferece reconhecimento de fala. Abra no Chrome ou Edge, ou use a gravação local.';
  }
  return 'O serviço de fala do navegador não respondeu. Verifique a conexão e tente de novo; a gravação local continua disponível.';
}

function maybeAutoStartMic() {
  const live = state.shadow.live;
  if (!live.active || !live.supported || live.micOn || live.micStarting) return;
  if (live.micManualOff) return;
  if (live.micPermission === 'denied' || live.micPermission === 'error') return;
  if (live.micPermission === 'granted') {
    void startLiveMicrophone({ auto: true });
    return;
  }
  void ensureLiveMicPermission({ prompt: true }).then((granted) => {
    if (granted && live.active) void startLiveMicrophone({ auto: true });
  });
}

function startLiveShadowing(startMs = state.startInfo?.startMs || 0, { startPaused = false } = {}) {
  if (!state.transcript || !state.playerReady) return;
  if (state.shadow.live.micPermission !== 'granted') return;
  if (state.replayActive) stopListeningReplay({ pause: true });
  stopRecording({ silent: true, discard: true });
  stopLiveMicrophone({ silent: true });
  stopTick();

  const live = state.shadow.live;
  live.startPaused = Boolean(startPaused);
  if (live.endTimer) {
    window.clearTimeout(live.endTimer);
    live.endTimer = null;
  }
  if (live.retryTimer) {
    window.clearTimeout(live.retryTimer);
    live.retryTimer = null;
  }
  live.active = true;
  live.error = '';
  live.ending = false;
  live.paused = false;
  live.networkRetry = 0;
  live.deviceHint = false;
  live.holdLineIndex = null;
  live.lineRate = state.settings.speed;
  live.guided = { active: false, step: 0, playing: false, stopAtMs: 0 };
  live.lines = buildShadowLines(
    state.transcript.words,
    startMs,
    state.transcript.durationMs || 0,
    segmentDurationMs(),
    { snap: state.settings.snap },
  );
  if (!live.lines.length) {
    live.active = false;
    state.phase = 'paused';
    toast('Não encontrei fala para o shadowing neste ponto.', 'warn');
    renderPanel();
    return;
  }

  live.lineIndex = 0;
  live.delayMs = clamp(Number(live.delayMs) || 800, 0, 4000);
  live.expectedCount = 0;
  live.finalText = '';
  live.interimText = '';
  live.recognized = '';
  live.result = null;
  live.lastAlignAt = 0;
  live.wordMarks = [];
  live.rhythm = null;
  state.answer = '';
  state.result = null;
  state.attempts = 0;
  state.phase = 'shadowing';
  state.endedVideo = false;
  state.autoSkip = 0;
  state.lastTime = -1;
  state.startedAt = performance.now();
  state.lastProgressAt = performance.now();
  state.stallNotified = false;

  const first = live.lines[0];
  state.segment.index = 0;
  state.segment.startMs = first.startMs;
  state.segment.cutTargetMs = first.endMs;
  state.segment.cutMs = first.endMs;
  state.segment.reference = first.reference;
  markSeek(startMs);

  renderPanel();
  updateTransport();
  updateMetrics();
  updatePlayIcon();
  setText('#now-label', 'Shadowing ao vivo — fale junto');
  const overlay = $('#player-status');
  if (overlay) overlay.hidden = true;

  state.player.setRate(state.settings.speed);
  if (startPaused) {
    live.paused = true;
    state.player.pause();
    state.player.seek(startMs / 1000);
    updateLiveDom();
    updateTransport();
    updatePlayIcon();
    renderPanel();
    setText('#now-label', 'Pronto para começar');
    saveStored();
    return;
  }
  state.player.seekAndPlay(startMs / 1000);
  startTick();
  maybeAutoStartMic();
  saveStored();
}

function applyLiveLine(index) {
  const live = state.shadow.live;
  const line = live.lines[index];
  if (!line) return;
  live.lineIndex = index;
  live.expectedCount = 0;
  live.finalText = '';
  live.interimText = '';
  live.recognized = '';
  live.result = null;
  live.lastAlignAt = 0;
  live.wordMarks = [];
  live.rhythm = null;
  state.segment.index = line.index;
  state.segment.startMs = line.startMs;
  state.segment.cutTargetMs = line.endMs;
  state.segment.cutMs = line.endMs;
  state.segment.reference = line.reference;
  state.answer = '';
  state.result = null;
  clearKaraoke();
  updateLiveHeader();
  updateLiveDom();
  updateKaraoke(liveEffectiveMs() / 1000);
  flashLiveLine();
}

function flashLiveLine() {
  for (const selector of ['#shadow-text', '#live-attempt']) {
    const element = $(selector);
    if (!element) continue;
    element.classList.remove('is-new-line');
    void element.offsetWidth;
    element.classList.add('is-new-line');
  }
}

function updateLiveHeader() {
  const line = currentLiveLine();
  if (!line) return;
  const live = state.shadow.live;
  setText(
    '#live-range',
    `${formatPrecise(line.startMs)} → ${formatPrecise(line.endMs)} · ${formatDuration(
      (line.endMs - line.startMs) / 1000,
    )}`,
  );
  setText('#live-line-label', `linha ${live.lineIndex + 1} de ${live.lines.length}`);
}

function updateLiveProgress(effectiveMs = liveEffectiveMs()) {
  const line = currentLiveLine();
  const bar = $('#live-bar');
  if (!line || !bar) return;
  const span = Math.max(1, line.endMs - line.startMs);
  const width = clamp(((effectiveMs - line.startMs) / span) * 100, 0, 100);
  bar.style.width = `${width}%`;
}

function updateLiveAlignment() {
  const live = state.shadow.live;
  if (!live.active || live.paused) return;
  const line = currentLiveLine();
  if (!line) return;
  const effective = liveEffectiveMs();
  const expected = expectedReferenceWords(line.reference, effective, 280);
  const text = live.recognized.trim();
  live.expectedCount = expected.length;

  if (text && expected.length) {
    const full = scoreAttempt(line.reference.words, text);
    const expectedStatuses = full.alignedRef.slice(0, expected.length);
    const correctExpected = expectedStatuses.filter((item) => item.status === 'correct').length;
    const extras = full.alignedUser.filter((item) => item.status === 'extra').length;
    live.result = {
      ...full,
      correct: correctExpected,
      total: expected.length,
      accuracy: Math.round((correctExpected / (expected.length + extras)) * 1000) / 10,
      live: true,
    };
    live.rhythm = analyzeRhythm({
      reference: line.reference,
      ops: full.ops,
      marks: live.wordMarks,
      delayMs: live.delayMs,
      elapsedMs: (state.player?.time() || 0) * 1000,
    });
  } else {
    live.result = null;
  }

  live.lastAlignAt = performance.now();
  state.segment.reference = line.reference;
  state.segment.startMs = line.startMs;
  state.segment.cutTargetMs = line.endMs;
  state.segment.cutMs = line.endMs;
  state.answer = text;
  state.result = live.result;
  updateLiveDom();
  updateLiveProgress(effective);
  updateKaraoke(effective / 1000);
}

function updateLiveDom() {
  const live = state.shadow.live;
  const line = currentLiveLine();
  if (!live.active || !line) return;

  const referenceHost = $('#shadow-text');
  if (referenceHost) {
    referenceHost.innerHTML = renderLiveReference(
      line.reference,
      live.expectedCount,
      live.result,
      state.pendingWordKeys,
    );
    referenceHost.classList.toggle('blurred', Boolean(state.shadow.blurred));
  }

  const attemptHost = $('#live-attempt');
  if (attemptHost) {
    attemptHost.innerHTML = renderLiveAttempt(live.recognized, live.result, live.micOn);
  }

  const scoreValue = $('#live-score-value');
  const scoreUnit = $('#live-score-unit');
  const scoreBox = $('#live-score');
  if (scoreValue) scoreValue.textContent = live.result ? String(Math.round(live.result.accuracy)) : '—';
  if (scoreUnit) scoreUnit.hidden = !live.result;
  if (scoreBox) {
    scoreBox.classList.toggle('is-empty', !live.result);
    scoreBox.classList.toggle('is-hidden', Boolean(state.shadow.hideScore));
  }
  const scoreToggle = $('#live-score-toggle');
  if (scoreToggle) {
    scoreToggle.textContent = state.shadow.hideScore ? 'mostrar nota' : 'esconder nota';
  }
  const pauseLabel = $('#live-pause .live-pause-label');
  if (pauseLabel) pauseLabel.textContent = live.paused ? 'Retomar' : 'Pausar';

  const normalSpeed = $('#live-normal-speed');
  if (normalSpeed) {
    normalSpeed.hidden = Math.abs((live.lineRate || 1) - state.settings.speed) < 0.001;
  }

  const rhythm = live.rhythm || null;
  const badge = $('#live-rhythm-badge');
  if (badge) {
    badge.textContent = rhythm?.label || 'coletando';
    badge.className = `rhythm-badge ${rhythm?.tone || 'is-mid'}`;
  }
  setText(
    '#live-latency',
    rhythm?.avgDeltaMs === null || rhythm?.avgDeltaMs === undefined
      ? '—'
      : `${rhythm.avgDeltaMs >= 0 ? '+' : '−'}${(
          Math.abs(rhythm.avgDeltaMs) / 1000
        ).toFixed(1)} s`,
  );
  setText('#live-wpm', rhythm?.wpm ? String(rhythm.wpm) : '—');
  setText('#live-pauses', rhythm ? String(rhythm.pauses) : '—');
  setText('#live-words', live.result ? `${live.result.correct} de ${live.result.total}` : '—');

  const status = liveStatus(live);
  const statusElement = $('#live-status');
  if (statusElement) {
    statusElement.className = `live-state ${status.tone}`;
    const statusText = statusElement.querySelector('.live-status-text');
    if (statusText) statusText.textContent = status.text;
  }

  const mic = $('#live-mic');
  if (mic) {
    mic.classList.toggle('is-on', Boolean(live.micOn));
    mic.setAttribute('aria-pressed', live.micOn ? 'true' : 'false');
    mic.disabled = Boolean(live.micStarting);
    const label = mic.querySelector('.live-mic-label');
    if (label) {
      label.textContent = live.micStarting
        ? 'Ligando microfone…'
        : live.micOn
          ? 'Microfone ligado'
          : 'Ligar microfone';
    }
  }

  const blur = $('#live-blur');
  if (blur) blur.textContent = state.shadow.blurred ? 'mostrar texto' : 'esconder texto';

  const error = $('#live-error');
  if (error) {
    error.hidden = !live.error;
    error.textContent = live.error;
  }

  updateLiveHeader();
  updateKaraoke(liveEffectiveMs() / 1000);
}

async function startLiveMicrophone({ auto = false } = {}) {
  const live = state.shadow.live;
  if (!live.active || live.micOn || live.micStarting) return;
  if (state.recording) {
    toast('Pare a gravação para ligar o microfone ao vivo.', 'warn');
    return;
  }
  if (!live.supported) {
    live.error =
      'Reconhecimento ao vivo indisponível neste navegador. Use Chrome ou Edge, ou grave sua voz para comparar.';
    updateLiveDom();
    toast(live.error, 'warn');
    return;
  }

  live.micStarting = true;
  updateLiveDom();
  if (live.deviceStatus === 'unknown') await probeSpeechSupport();
  const granted = await ensureLiveMicPermission({ prompt: true });
  live.micStarting = false;

  if (!live.active) return;
  if (live.micOn) return;

  if (!granted) {
    live.error = micPermissionMessage();
    updateLiveDom();
    toast(live.error, 'warn');
    return;
  }

  live.micOn = true;
  live.micManualOff = false;
  live.error = '';
  live.paused = false;
  live.networkRetry = 0;
  live.listening = false;
  startLiveRecognizer();
  updateLiveDom();
  if (!auto) toast('Microfone ligado. Fale junto com o vídeo.', '');
}

function startLiveRecognizer() {
  const live = state.shadow.live;
  if (!live.micOn || !live.active) return;
  if (live.processing === 'device' && !canUseOnDeviceSpeech()) {
    live.processing = 'cloud';
  }
  live.recognizer = createLiveRecognizer({
    lang: live.lang,
    onDevice: live.processing === 'device',
    onResult: ({ finalChunk, interim }) => {
      if (!live.micOn) return;
      if (live.paused) return;
      live.networkRetry = 0;
      if (finalChunk) live.finalText = `${live.finalText} ${finalChunk}`.trim();
      live.interimText = interim;
      live.recognized = `${live.finalText} ${live.interimText}`.trim();
      const words = live.recognized.split(/\s+/).filter(Boolean);
      if (words.length > live.wordMarks.length) {
        const atMs = Math.round((state.player?.time() || 0) * 1000);
        for (let index = live.wordMarks.length; index < words.length; index += 1) {
          live.wordMarks.push({ word: words[index], atMs });
        }
      }
      live.lastAlignAt = 0;
      updateLiveAlignment();
    },
    onError: (code) => handleLiveSpeechError(code),
    onEnd: () => handleLiveSpeechEnd(),
  });
  if (!live.recognizer) {
    live.micOn = false;
    live.listening = false;
    live.error = 'Não foi possível iniciar o reconhecimento de fala neste navegador.';
    updateLiveDom();
    return;
  }
  try {
    live.recognizer.start();
    live.listening = true;
    live.error = '';
  } catch {
    live.micOn = false;
    live.listening = false;
    live.error = 'O reconhecimento de fala não iniciou. Tente de novo.';
    updateLiveDom();
  }
}

function handleLiveSpeechEnd() {
  const live = state.shadow.live;
  live.listening = false;
  if (!live.micOn || !live.active) {
    updateLiveDom();
    return;
  }
  updateLiveDom();
  if (live.restartTimer || live.retryTimer) return;
  live.restartTimer = window.setTimeout(() => {
    live.restartTimer = null;
    if (live.micOn && live.active) startLiveRecognizer();
  }, 280);
}

function stopLiveSpeechForError(message) {
  const live = state.shadow.live;
  if (live.restartTimer) {
    window.clearTimeout(live.restartTimer);
    live.restartTimer = null;
  }
  if (live.retryTimer) {
    window.clearTimeout(live.retryTimer);
    live.retryTimer = null;
  }
  live.error = message;
  live.micOn = false;
  live.listening = false;
  live.recognizer = null;
  renderPanel();
  toast(message, 'warn');
}

function handleLiveSpeechError(code) {
  const live = state.shadow.live;
  if (code === 'no-speech' || code === 'aborted') {
    updateLiveDom();
    return;
  }
  if (code === 'network' || code === 'service-not-allowed') {
    live.deviceHint = true;
  }

  // The browser has the API but its cloud speech service is blocked or
  // unreachable (Brave, Chromium, embedded browsers, restricted networks).
  // Prefer the on-device engine when the current browser can run it.
  if (
    (code === 'network' || code === 'service-not-allowed') &&
    live.processing !== 'device' &&
    canUseOnDeviceSpeech()
  ) {
    live.processing = 'device';
    live.error = '';
    live.networkRetry = 0;
    live.deviceHint = false;
    stopLiveMicrophone({ silent: true });
    live.micOn = true;
    live.listening = false;
    startLiveRecognizer();
    renderPanel();
    toast('Serviço de fala indisponível; usando o reconhecimento local.', '');
    return;
  }

  if (code === 'network' && live.processing !== 'device' && live.networkRetry < 2) {
    live.networkRetry += 1;
    live.error = '';
    live.listening = false;
    updateLiveDom();
    if (!live.retryTimer) {
      const delay = live.networkRetry === 1 ? 400 : 900;
      live.retryTimer = window.setTimeout(() => {
        live.retryTimer = null;
        if (live.micOn && live.active) startLiveRecognizer();
      }, delay);
    }
    return;
  }

  if (code === 'not-allowed') {
    live.micPermission = 'denied';
  }

  let message = 'O reconhecimento de fala falhou.';
  if (code === 'network') {
    message = canInstallOnDeviceSpeech()
      ? 'O serviço de fala do navegador não respondeu. Clique em “Usar reconhecimento local” para continuar sem ele.'
      : browserSpeechHint();
  } else if (code === 'service-not-allowed') {
    message = 'O navegador bloqueou o serviço de reconhecimento de fala.';
  } else if (code === 'not-allowed') {
    message = 'Permissão do microfone negada. Libere o acesso no navegador.';
  } else if (code === 'audio-capture') {
    message = 'Nenhum microfone foi encontrado.';
  } else if (code === 'language-not-supported') {
    message =
      live.processing === 'device'
        ? 'O reconhecimento local não tem o idioma escolhido. Troque o idioma ou use a gravação local.'
        : 'O idioma escolhido não é suportado pelo reconhecimento deste navegador.';
  }
  stopLiveSpeechForError(message);
}

function stopLiveMicrophone({ silent = false, manual = false } = {}) {
  const live = state.shadow.live;
  if (live.restartTimer) {
    window.clearTimeout(live.restartTimer);
    live.restartTimer = null;
  }
  if (live.retryTimer) {
    window.clearTimeout(live.retryTimer);
    live.retryTimer = null;
  }
  live.micOn = false;
  live.listening = false;
  live.micStarting = false;
  if (manual) live.micManualOff = true;
  const recognizer = live.recognizer;
  live.recognizer = null;
  if (recognizer) {
    try {
      recognizer.stop();
    } catch {
      // Already stopped.
    }
  }
  if (!silent) {
    if (live.active) updateLiveDom();
    else renderPanel();
  }
}

async function enableOnDeviceSpeech() {
  const live = state.shadow.live;
  if (!live.active || live.deviceStatus === 'downloading') return;
  live.error = '';
  live.deviceStatus = 'downloading';
  renderPanel();
  const installed = await installLiveSpeechLanguage(live.lang);
  await probeSpeechSupport();
  if (!canUseOnDeviceSpeech()) {
    live.error = installed
      ? 'O pacote foi baixado, mas o navegador ainda não o liberou. Tente de novo em instantes.'
      : 'Não foi possível baixar o reconhecimento local. Verifique a conexão e tente de novo.';
    renderPanel();
    toast(live.error, 'warn');
    return;
  }
  live.processing = 'device';
  live.networkRetry = 0;
  live.deviceHint = false;
  live.error = '';
  live.micManualOff = false;
  live.micPermission = live.micPermission === 'denied' ? live.micPermission : 'granted';
  stopLiveMicrophone({ silent: true });
  live.micOn = true;
  live.micStarting = false;
  startLiveRecognizer();
  renderPanel();
  toast('Reconhecimento local ativado.', '');
}

function finalizeLiveLine() {
  const live = state.shadow.live;
  const line = currentLiveLine();
  if (!line) return;
  const text = live.recognized.trim();
  if (!text) return;
  const result = scoreAttempt(line.reference.words, text);
  if (!result.total) return;
  const record = {
    index: line.index,
    startMs: line.startMs,
    endMs: line.endMs,
    refText: line.reference.text,
    answer: text,
    result,
    attempts: 1,
    accuracy: result.accuracy,
    updatedAt: new Date().toISOString(),
  };
  const existing = state.history.findIndex(
    (item) => Math.round(Number(item.startMs) || 0) === Math.round(Number(record.startMs) || 0),
  );
  if (existing >= 0) state.history[existing] = record;
  else state.history.push(record);
  state.history.sort((a, b) => (a.startMs || 0) - (b.startMs || 0));
  if (state.history.length > 120) state.history = state.history.slice(-120);
  const lineKey = `line:${line.index}`;
  if (!state.notebookLines.has(lineKey)) {
    state.notebookLines.add(lineKey);
    noteMisses(result, line.reference.text);
    recordPracticeOnce(`shadow:${line.index}`, {
      seconds: Math.max(0, (line.endMs - line.startMs) / 1000),
      segments: 1,
      correct: result.correct,
      total: result.total,
    });
  }
  renderHistorySection();
  updateMetrics();
  saveStored();
}

function updateLiveShadowing(time, now) {
  const live = state.shadow.live;
  if (!live.active || !live.lines.length) return;
  if (seekIsSettling(time, now)) return;
  const effective = Math.max(0, time * 1000 - live.delayMs);
  if (live.guided?.active) {
    const line = currentLiveLine();
    if (!line) return;
    updateLiveProgress(effective);
    updateKaraoke(effective / 1000);
    if (live.guided.playing) {
      const expectedCount = expectedReferenceWords(line.reference, effective, 280).length;
      if (live.micOn && (expectedCount !== live.expectedCount || now - live.lastAlignAt > 220)) {
        updateLiveAlignment();
      }
      if (time * 1000 >= line.endMs - 20) {
        finalizeLiveLine();
        if (live.micOn && live.recognized.trim()) {
          const full = scoreAttempt(line.reference.words, live.recognized.trim());
          if (full.total) {
            live.result = full;
            live.expectedCount = line.reference.words.length;
            state.result = full;
          }
        }
        live.guided.playing = false;
        live.holdLineIndex = null;
        live.paused = true;
        state.selfPause = true;
        state.player.pause();
        window.setTimeout(() => {
          state.selfPause = false;
        }, 320);
        stopTick();
        updateLiveProgress(line.endMs);
        updateLiveDom();
        updateTransport();
        updatePlayIcon();
        setText('#now-label', 'Linha concluída — escolha o próximo passo');
      }
    }
    state.lastTime = time;
    return;
  }
  let index = live.lineIndex;
  if (live.holdLineIndex !== null) {
    const hold = live.lines[live.holdLineIndex];
    if (hold && effective < hold.endMs) {
      index = live.holdLineIndex;
    } else {
      live.holdLineIndex = null;
      live.lineRate = state.settings.speed;
      if (state.playerReady) state.player.setRate(state.settings.speed);
      updateLiveDom();
    }
  }
  if (live.holdLineIndex === null) {
    index = lineIndexAt(live.lines, effective);
  }
  if (index >= 0 && index !== live.lineIndex) {
    finalizeLiveLine();
    applyLiveLine(index);
  }
  const line = currentLiveLine();
  if (!line) return;
  updateLiveProgress(effective);
  updateKaraoke(effective / 1000);
  const expectedCount = expectedReferenceWords(line.reference, effective, 280).length;
  if (live.micOn) {
    if (expectedCount !== live.expectedCount || now - live.lastAlignAt > 220) {
      updateLiveAlignment();
    }
  } else if (!live.result && expectedCount !== live.expectedCount) {
    live.expectedCount = expectedCount;
    updateLiveDom();
  }
}

function scheduleLiveFinish() {
  const live = state.shadow.live;
  if (!live.active || live.ending) return;
  live.ending = true;
  stopTick();
  live.endTimer = window.setTimeout(() => {
    live.endTimer = null;
    finishLiveShadowing();
  }, Math.max(700, live.delayMs + 700));
  setText('#now-label', 'Fim do vídeo — finalizando…');
  updateLiveDom();
}

function finishLiveShadowing({ early = false } = {}) {
  const live = state.shadow.live;
  if (!live.active) return;
  state.finishedEarly = early;
  stopSmartSession({ silent: true });
  finalizeLiveLine();
  stopLiveMicrophone({ silent: true });
  if (live.endTimer) {
    window.clearTimeout(live.endTimer);
    live.endTimer = null;
  }
  stopTick();
  live.active = false;
  live.ending = false;
  live.paused = false;
  state.player?.pause();
  state.phase = 'done';
  state.endedVideo = true;
  state.attempts = state.history.length;
  state.sessionEndedAt = state.sessionEndedAt || Date.now();
  prepareFinishReview();
  renderPanel();
  updateTransport();
  updateMetrics();
  renderHistorySection();
  setText('#now-label', 'Sessão concluída');
  saveStored();
}

function stopLiveShadowing({ silent = false } = {}) {
  const live = state.shadow.live;
  if (live.endTimer) {
    window.clearTimeout(live.endTimer);
    live.endTimer = null;
  }
  stopLiveMicrophone({ silent: true });
  live.active = false;
  live.ending = false;
  live.paused = false;
  live.guided = { active: false, step: 0, playing: false, stopAtMs: 0 };
  live.holdLineIndex = null;
  live.lineRate = state.settings.speed;
  live.lines = [];
  live.recognized = '';
  live.finalText = '';
  live.interimText = '';
  live.result = null;
  live.expectedCount = 0;
  clearKaraoke();
  if (!silent) {
    state.player?.pause();
    state.phase = 'paused';
    renderPanel();
    updateTransport();
  }
}

function restartLiveShadowing() {
  finalizeLiveLine();
  stopLiveMicrophone({ silent: true });
  startLiveShadowing(state.startInfo?.startMs || 0);
}

function seekLiveLine(index, { slow = false } = {}) {
  const live = state.shadow.live;
  if (!live.active || !live.lines.length) return;
  const target = Math.min(Math.max(0, index), live.lines.length - 1);
  finalizeLiveLine();
  live.holdLineIndex = target;
  live.lineRate = slow ? Math.min(0.75, Number(state.settings.speed) || 1) : state.settings.speed;
  live.paused = false;
  live.startPaused = false;
  if (live.guided?.active) {
    live.guided.playing = true;
    live.guided.stopAtMs = live.lines[target].endMs;
  }
  applyLiveLine(target);
  live.holdLineIndex = target;
  live.lineRate = slow ? Math.min(0.75, Number(state.settings.speed) || 1) : state.settings.speed;
  if (state.playerReady) {
    state.player.setRate(live.lineRate);
    markSeek(live.lines[target].startMs);
    state.player.seekAndPlay(live.lines[target].startMs / 1000);
    startTick();
  }
  updateTransport();
  updatePlayIcon();
  setText('#now-label', slow ? 'Repetindo devagar — fale junto' : 'Repetindo a linha — fale junto');
  updateLiveDom();
}

function repeatLiveLine({ slow = false } = {}) {
  const live = state.shadow.live;
  if (slow) {
    const rate = Math.min(0.75, Number(state.settings.speed) || 1);
    toast(
      `Linha em ${String(rate).replace('.', ',')}×; use “voltar ao normal” quando quiser.`,
      '',
    );
  }
  seekLiveLine(live.lineIndex, { slow });
}

function previousLiveLine() {
  const live = state.shadow.live;
  seekLiveLine(live.lineIndex - 1);
}

function nextGuidedLine() {
  const live = state.shadow.live;
  if (live.lineIndex < live.lines.length - 1) {
    finalizeLiveLine();
    pauseGuidedPlayback({ seekToStart: false });
    const target = live.lineIndex + 1;
    state.shadow.blurred = true;
    stopLiveMicrophone({ silent: true });
    live.lineRate = state.settings.speed;
    live.holdLineIndex = null;
    applyLiveLine(target);
    live.guided = { active: true, step: 0, playing: false, stopAtMs: 0, revealed: false };
    state.shadow.hideScore = false;
    if (state.playerReady) {
      markSeek(live.lines[target].startMs);
      state.player.setRate(state.settings.speed);
      state.player.seek(live.lines[target].startMs / 1000);
      state.player.pause();
    }
    live.paused = true;
    stopTick();
    setText('#now-label', 'Roteiro guiado — próxima linha');
    renderPanel();
    window.setTimeout(() => {
      if (!live.active) return;
      updateTransport();
      updateLiveDom();
    }, 180);
  } else {
    live.guided = { active: false, step: 0, playing: false, stopAtMs: 0 };
    pauseGuidedPlayback({ seekToStart: false });
    renderPanel();
    toast('Fim do roteiro guiado. Use “repetir linha” ou siga no seu ritmo.', '');
  }
}

function pauseGuidedPlayback({ seekToStart = false } = {}) {
  const live = state.shadow.live;
  const line = currentLiveLine();
  live.guided.playing = false;
  if (state.playerReady) {
    state.player.pause();
    if (seekToStart && line) {
      markSeek(line.startMs);
      state.player.seek(line.startMs / 1000);
    }
  }
  live.paused = true;
  stopTick();
  updateLiveDom();
  updateTransport();
  updatePlayIcon();
  window.setTimeout(() => {
    if (!live.active) return;
    updateTransport();
    updateLiveDom();
  }, 180);
}

function playGuidedLine({ mic = false } = {}) {
  const live = state.shadow.live;
  const line = currentLiveLine();
  if (!line) return;
  finalizeLiveLine();
  if (!mic) stopLiveMicrophone({ silent: true });
  live.lineRate = state.settings.speed;
  live.holdLineIndex = null;
  applyLiveLine(live.lineIndex);
  live.guided.playing = true;
  live.guided.stopAtMs = line.endMs;
  live.paused = false;
  live.startPaused = false;
  if (mic && !live.micOn) void startLiveMicrophone();
  if (state.playerReady) {
    state.player.setRate(state.settings.speed);
    markSeek(line.startMs);
    state.player.seekAndPlay(line.startMs / 1000);
    startTick();
  }
  updateTransport();
  updatePlayIcon();
  setText('#now-label', 'Roteiro guiado — acompanhe a linha');
  updateLiveDom();
}

function setGuidedStep(step) {
  const live = state.shadow.live;
  const next = Math.max(0, Math.min(4, step));
  live.guided = { active: true, step: next, playing: false, stopAtMs: 0, revealed: false };
  stopLiveMicrophone({ silent: true });
  state.shadow.blurred = next === 0 || next === 3;
  state.shadow.hideScore = next === 4;
  pauseGuidedPlayback({ seekToStart: next === 1 });
  setText(
    '#now-label',
    next === 1
      ? 'Roteiro guiado — leia a linha em voz alta'
      : 'Roteiro guiado — escolha o próximo passo',
  );
  renderPanel();
}

function toggleGuided() {
  const live = state.shadow.live;
  const active = Boolean(live.guided?.active);
  if (active) {
    live.guided = { active: false, step: 0, playing: false, stopAtMs: 0, revealed: false };
    live.holdLineIndex = null;
    state.shadow.hideScore = false;
    pauseGuidedPlayback({ seekToStart: false });
    renderPanel();
    toast('Roteiro desligado. O vídeo fica pausado; dê play para voltar ao modo contínuo.', '');
    return;
  }
  finalizeLiveLine();
  live.guided = { active: true, step: 0, playing: false, stopAtMs: 0, revealed: false };
  live.lineRate = state.settings.speed;
  if (state.playerReady) state.player.setRate(state.settings.speed);
  state.shadow.blurred = true;
  state.shadow.hideScore = false;
  stopLiveMicrophone({ silent: true });
  pauseGuidedPlayback({ seekToStart: true });
  setText('#now-label', 'Roteiro guiado — o vídeo está sob controle');
  renderPanel();
  toast('Roteiro ligado. O vídeo está pausado; use o primeiro passo.', '');
}

function runGuidedStep() {
  const live = state.shadow.live;
  if (!live.guided?.active) return;
  const step = live.guided.step || 0;
  if (step === 0) {
    state.shadow.blurred = true;
    playGuidedLine({ mic: false });
    return;
  }
  if (step === 1) {
    // Passo de leitura: nada no player para disparar. Só garante o texto visível.
    state.shadow.blurred = false;
    live.guided.playing = false;
    stopLiveMicrophone({ silent: true });
    pauseGuidedPlayback({ seekToStart: true });
    setText('#now-label', 'Roteiro guiado — leia a linha em voz alta');
    renderPanel();
    return;
  }
  if (step === 2) {
    state.shadow.blurred = false;
    playGuidedLine({ mic: true });
    return;
  }
  if (step === 3) {
    state.shadow.blurred = true;
    playGuidedLine({ mic: true });
    return;
  }
  live.guided.revealed = true;
  state.shadow.blurred = false;
  state.shadow.hideScore = false;
  stopLiveMicrophone({ silent: true });
  pauseGuidedPlayback({ seekToStart: false });
  setText('#now-label', 'Roteiro guiado — compare a nota');
  renderPanel();
}

function hideGuidedResult() {
  const live = state.shadow.live;
  if (!live.guided?.active) return;
  live.guided.revealed = false;
  state.shadow.hideScore = true;
  setText('#now-label', 'Roteiro guiado — resultado escondido');
  renderPanel();
}

function advanceGuidedStep() {
  const live = state.shadow.live;
  if (!live.guided?.active) return;
  const step = live.guided.step || 0;
  if (step >= 4) {
    nextGuidedLine();
    return;
  }
  setGuidedStep(step + 1);
}

function paintKaraoke(host, timeSec, slot) {
  if (!host) return;
  const spans = host.querySelectorAll('[data-start][data-end]');
  if (!spans.length) return;
  const ms = timeSec * 1000;
  let active = null;
  for (const span of spans) {
    const start = Number(span.dataset.start);
    const end = Number(span.dataset.end);
    if (ms >= start - 20 && ms < end + 60) {
      active = span;
      break;
    }
  }
  const current = state[slot];
  if (current && current !== active) {
    current.classList.remove('active');
  }
  if (active && active !== current) {
    active.classList.add('active');
  }
  state[slot] = active;
}

function clearPaint(slot) {
  const current = state[slot];
  if (current) {
    current.classList.remove('active');
    state[slot] = null;
  }
}

function updateKaraoke(timeSec) {
  paintKaraoke($('#shadow-text'), timeSec, 'activeWord');
}

function clearKaraoke() {
  clearPaint('activeWord');
}

function updateReviewKaraoke(timeSec) {
  paintKaraoke($('#panel-content .js-ref-line'), timeSec, 'reviewWord');
}

function clearReviewKaraoke() {
  clearPaint('reviewWord');
}

function highlightReviewToken(text, charIndex) {
  const host = $('#panel-content .js-ref-line');
  if (!host) return;
  const spans = host.querySelectorAll('.w');
  if (!spans.length) return;
  let index = -1;
  const re = /\S+/g;
  let match = re.exec(text);
  while (match) {
    index += 1;
    if (match.index >= charIndex || charIndex < match.index + match[0].length) break;
    match = re.exec(text);
  }
  if (index < 0) return;
  const span = spans[Math.min(index, spans.length - 1)];
  if (!span) return;
  if (state.reviewWord && state.reviewWord !== span) {
    state.reviewWord.classList.remove('active');
  }
  span.classList.add('active');
  state.reviewWord = span;
}

async function toggleRecording() {
  if (state.recording) {
    await stopRecording();
    return;
  }
  if (!state.shadow.supported) {
    toast('Seu navegador não permite gravar áudio.', 'warn');
    return;
  }
  if (state.shadow.live.active) stopLiveMicrophone({ silent: true });
  try {
    state.recorder = createVoiceRecorder();
    await state.recorder.start();
    state.recording = true;
    if (state.shadow.audioUrl) {
      URL.revokeObjectURL(state.shadow.audioUrl);
      state.shadow.audioUrl = '';
    }
    renderPanel();
  } catch (error) {
    toast(error?.message || 'Não foi possível gravar.', 'warn');
  }
}

async function stopRecording({ silent = false, discard = false } = {}) {
  if (!state.recording || !state.recorder) return;
  try {
    const result = await state.recorder.stop();
    state.recording = false;
    if (!discard && result?.url) {
      if (state.shadow.audioUrl) URL.revokeObjectURL(state.shadow.audioUrl);
      state.shadow.audioUrl = result.url;
    }
  } catch {
    state.recording = false;
    if (!silent) toast('A gravação falhou.', 'warn');
  } finally {
    state.recorder = null;
    if (!silent) renderPanel();
  }
}

// ------------------------------------------------------------- persistence

function saveStored() {
  if (!state.transcript) return;
  if (!state.sessionCreatedAt) state.sessionCreatedAt = new Date().toISOString();
  const positionMs = state.phase === 'done'
    ? (state.transcript.durationMs || state.segment.cutMs || state.segment.startMs)
    : state.shadow.live.active && state.playerReady
      ? Math.round(state.player.time() * 1000)
      : ['reviewing', 'shadowing'].includes(state.phase)
        ? state.segment.cutMs || state.segment.startMs
        : state.segment.startMs;
  store.saveStoredSession({
    videoId: state.transcript.videoId,
    title: state.transcript.title,
    author: state.transcript.author,
    trackKey: state.trackKey,
    settings: {
      intervalSec: state.settings.intervalSec,
      mode: state.settings.mode,
      snap: state.settings.snap,
      sound: state.settings.sound,
      speed: state.settings.speed,
      volume: state.settings.volume,
    },
    positionMs,
    history: state.history,
    ended: state.phase === 'done' || state.endedVideo,
    createdAt: state.sessionCreatedAt,
  });
  store.addRecent({
    videoId: state.transcript.videoId,
    title: state.transcript.title,
    author: state.transcript.author,
    mode: state.settings.mode,
    accuracy: averageAccuracy(),
  });
  renderRecentBlock();
}

async function resumeStoredSession() {
  const session = store.loadStoredSession();
  if (!session) return;
  state.settings = normalizeSettings(session.settings);
  if (state.settings.volume > 0) state.lastVolume = state.settings.volume;
  applySettingsToForm();
  const input = session.videoId;
  $('#video-url').value = input;
  ensureLoadMode();
  if (session.settings?.startMs != null) {
    $('#start-time').value = '';
  }
  const card = $('#ready-card');
  if (card) {
    card.hidden = false;
    card.innerHTML = renderReadySkeleton();
  }
  const result = await fetchAndPrepare({
    input,
    track: session.trackKey || null,
    startMs: null,
    skeleton: false,
  });
  if (!result) {
    renderResumeBlock();
    return;
  }
  state.history = Array.isArray(session.history) ? session.history : [];
  state.sessionCreatedAt = session.createdAt || null;
  renderResumeBlock();
  await enterSession({ autoStart: false, restore: session });
}

function discardStoredSession() {
  store.clearStoredSession();
  renderResumeBlock();
  toast('Sessão salva descartada.');
}

function exportSession() {
  if (!state.history.length) {
    toast('Ainda não há trechos corrigidos para exportar.', 'warn');
    return;
  }
  const payload = {
    app: 'echo-lab',
    version: 1,
    exportedAt: new Date().toISOString(),
    video: {
      id: state.transcript?.videoId,
      title: state.transcript?.title,
      author: state.transcript?.author,
      durationMs: state.transcript?.durationMs,
      track: state.transcript?.selectedTrack,
      timing: state.transcript?.timing,
      alignment: state.transcript?.alignment,
    },
    settings: state.settings,
    history: state.history,
    notebook: state.notebook,
    stats: state.stats,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = (state.transcript?.title || 'echo-sessao')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  anchor.href = url;
  anchor.download = `echo-${slug || 'sessao'}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Sessão exportada.');
}

async function copyReference() {
  const text = state.segment.reference?.text || '';
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast('Referência copiada.');
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      toast('Referência copiada.');
    } catch {
      toast('Não foi possível copiar.', 'warn');
    }
    textarea.remove();
  }
}

// --------------------------------------------------------------- lesson link

function buildLessonUrl() {
  if (!state.transcript?.videoId) return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('v', state.transcript.videoId);
  url.searchParams.set('lesson', '1');
  url.searchParams.set('mode', state.settings.mode);
  url.searchParams.set('interval', String(state.settings.intervalSec));
  url.searchParams.set('speed', String(state.settings.speed));
  const startMs = state.startInfo?.startMs || 0;
  if (startMs > 0) url.searchParams.set('start', (startMs / 1000).toFixed(2));
  return url.toString();
}

async function copyLessonLink() {
  const url = buildLessonUrl();
  if (!url) {
    toast('Carregue um vídeo antes de copiar o link.', 'warn');
    return false;
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link da lição copiado.');
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      toast('Link da lição copiado.');
      return true;
    } catch {
      toast('Não foi possível copiar o link.', 'warn');
      return false;
    } finally {
      textarea.remove();
    }
  }
}

// ------------------------------------------------------------------ focus

function syncFocusUi() {
  const active = Boolean(state.focusMode);
  document.body.classList.toggle('is-focus-mode', active);
  $('#session-view')?.classList.toggle('is-focus', active);
  setText('#focus-toggle', active ? 'Sair do foco' : 'Modo foco');
}

function toggleFocusMode(force) {
  if (state.view !== 'session') return;
  state.focusMode = typeof force === 'boolean' ? force : !state.focusMode;
  syncFocusUi();
  if (state.focusMode) toast('Modo foco. Pressione F ou o botão para sair.', '');
}

// ------------------------------------------------------------------ smart

function formatSmartTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function startSmartSession() {
  stopSmartSession({ silent: true });
  state.smart.active = true;
  state.smart.endsAt = Date.now() + 10 * 60 * 1000;
  state.smart.redoForIndex = null;
  const metric = $('#smart-metric');
  if (metric) metric.hidden = false;
  setText('#smart-timer', '10:00');
  state.smart.timer = window.setInterval(() => {
    if (!state.smart.active) return;
    const remaining = state.smart.endsAt - Date.now();
    setText('#smart-timer', formatSmartTime(remaining));
    if (remaining <= 0) finishSmartSession();
  }, 500);
  toast(
    state.settings.mode === 'shadowing'
      ? 'Treino de 10 minutos. O vídeo segue contínuo.'
      : 'Treino de 10 minutos. Trechos difíceis ganham uma segunda chance.',
    '',
  );
}

function stopSmartSession({ silent = false } = {}) {
  state.smart.active = false;
  if (state.smart.timer) {
    window.clearInterval(state.smart.timer);
    state.smart.timer = null;
  }
  const metric = $('#smart-metric');
  if (metric) metric.hidden = true;
  if (!silent) toast('Treino encerrado.');
}

function finishSmartSession() {
  if (!state.smart.active) return;
  const mode = state.settings.mode;
  stopSmartSession({ silent: true });
  if (state.shadow.live.active) {
    finishLiveShadowing({ early: true });
  } else {
    finishSession({ early: true });
  }
  toast(`Treino de 10 min concluído${mode === 'shadowing' ? '' : ' — veja o resumo'}.`, '');
}

// --------------------------------------------------------------- notebook

function notebookDueLabel(entry) {
  if (entry.learned) return 'aprendida';
  const due = Date.parse(entry.dueAt || 0);
  if (!Number.isFinite(due)) return 'revisar';
  const diff = due - Date.now();
  if (diff <= 0) return 'revisar agora';
  if (diff < 86400000) return 'revisar hoje';
  const days = Math.ceil(diff / 86400000);
  return `em ${days} dia${days === 1 ? '' : 's'}`;
}

function renderNotebookDialog() {
  const list = $('#notebook-list');
  const summaryEl = $('#notebook-summary');
  if (!list) return;
  const now = Date.now();
  const summary = notebookSummary(state.notebook, now);
  if (summaryEl) {
    summaryEl.textContent = summary.total
      ? `${summary.total} palavra${summary.total === 1 ? '' : 's'} · ${summary.due} para revisar`
      : 'Nenhuma palavra ainda.';
  }
  if (!state.notebook.length) {
    list.innerHTML =
      '<p class="panel-copy">Palavras erradas no ditado ou no shadowing entram aqui automaticamente. Você também pode adicionar uma abaixo.</p>';
    return;
  }
  const due = dueEntries(state.notebook, now);
  const pool = due.length ? due : [...state.notebook].sort((a, b) => Number(b.wrong || 0) - Number(a.wrong || 0));
  list.innerHTML = pool
    .slice(0, 30)
    .map((entry) => {
      const isDue = due.includes(entry);
      return `
        <div class="notebook-item ${isDue ? 'is-due' : ''}">
          <div class="notebook-word-row">
            <strong>${escapeHtml(entry.word)}</strong>
            <span class="notebook-due">${notebookDueLabel(entry)}</span>
          </div>
          ${entry.context ? `<p class="notebook-context" lang="en">${escapeHtml(entry.context)}</p>` : ''}
          <div class="notebook-meta">${entry.wrong || 0} erro${(entry.wrong || 0) === 1 ? '' : 's'} · ${
            entry.correct || 0
          } acerto${(entry.correct || 0) === 1 ? '' : 's'}</div>
          <div class="notebook-actions">
            <button class="text-link" type="button" data-action="note-speak" data-key="${escapeHtml(entry.key)}">ouvir</button>
            <button class="text-link" type="button" data-action="note-knew" data-key="${escapeHtml(entry.key)}">sabia</button>
            <button class="text-link" type="button" data-action="note-review" data-key="${escapeHtml(entry.key)}">revisar</button>
          </div>
        </div>`;
    })
    .join('');
}

function openNotebook() {
  renderNotebookDialog();
  const dialog = $('#notebook-dialog');
  if (dialog && !dialog.open) dialog.showModal();
}

function reviewNotebookWord(key, knew) {
  const entry = state.notebook.find((item) => item.key === key);
  if (!entry) return;
  const updated = reviewEntry(entry, knew);
  state.notebook = state.notebook.map((item) => (item.key === key ? updated : item));
  store.saveNotebook(state.notebook);
  refreshNotebookBadge();
  renderNotebookDialog();
}

function addNotebookWord() {
  const word = $('#note-word')?.value?.trim() || '';
  const context = $('#note-context')?.value?.trim() || '';
  if (!word) {
    $('#note-word')?.focus();
    return;
  }
  state.notebook = addMiss(state.notebook, word, context);
  store.saveNotebook(state.notebook);
  if ($('#note-word')) $('#note-word').value = '';
  if ($('#note-context')) $('#note-context').value = '';
  refreshNotebookBadge();
  renderNotebookDialog();
}

// ------------------------------------------------------------------- anki

function ankiDecks() {
  return state.anki?.decks || [];
}

function ankiDeck() {
  const decks = ankiDecks();
  if (!decks.length) return null;
  return decks.find((deck) => deck.id === state.ankiDeckId) || decks[0];
}

function ensureAnki() {
  if (!state.anki) state.anki = emptyAnki();
  if (!state.anki.decks.length) {
    const deck = createDeck('Meu baralho');
    state.anki.decks.push(deck);
    state.ankiDeckId = deck.id;
  }
  if (!ankiDeck()) state.ankiDeckId = state.anki.decks[0].id;
  state.anki.lastDeckId = state.ankiDeckId;
}

function saveAnkiState() {
  store.saveAnki(state.anki);
  refreshAnkiBadge();
  renderHome();
}

function renderSaveWordDecks() {
  const host = $('#save-word-decks');
  if (!host) return;
  ensureAnki();
  const decks = state.anki?.decks || [];
  const selected = state.saveWord?.deckId;
  host.innerHTML = decks
    .map((deck) => {
      const summary = deckSummary(state.anki.cards, deck.id);
      return `<button class="save-word-deck ${deck.id === selected ? 'is-active' : ''}" type="button" data-action="save-word-deck" data-deck="${escapeHtml(
        deck.id,
      )}"><span>${escapeHtml(deck.name)}</span><small>${summary.total} ${
        summary.total === 1 ? 'cartão' : 'cartões'
      }</small></button>`;
    })
    .join('');
}

function openSaveWordDialog(word, context = '', trigger = null) {
  const clean = String(word ?? '')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .trim();
  if (!clean) return;
  ensureAnki();
  const decks = state.anki?.decks || [];
  const preferred =
    decks.find((deck) => deck.id === state.anki?.lastDeckId)?.id ||
    decks.find((deck) => deck.id === state.ankiDeckId)?.id ||
    decks[0]?.id ||
    null;
  state.saveWord = {
    word: clean,
    context: String(context || '').slice(0, 220),
    trigger,
    deckId: preferred,
  };
  setText('#save-word-value', clean);
  setText('#save-word-context', state.saveWord.context || 'Sem contexto.');
  const input = $('#save-word-new-deck');
  if (input) input.value = '';
  const error = $('#save-word-error');
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
  renderSaveWordDecks();
  const dialog = $('#save-word-dialog');
  if (dialog && !dialog.open) dialog.showModal();
  window.setTimeout(() => input?.focus(), 30);
}

function closeSaveWordDialog() {
  state.saveWord = null;
  const dialog = $('#save-word-dialog');
  if (dialog?.open) dialog.close();
}

function confirmSaveWord() {
  const pending = state.saveWord;
  if (!pending) return;
  ensureAnki();
  const error = $('#save-word-error');
  const input = $('#save-word-new-deck');
  const name = String(input?.value || '').trim();
  let deck = null;
  if (name) {
    deck = (state.anki.decks || []).find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    ) || null;
    if (!deck) {
      deck = createDeck(name);
      state.anki.decks.push(deck);
    }
  } else {
    deck = (state.anki.decks || []).find((item) => item.id === pending.deckId) ||
      state.anki.decks?.[0] ||
      null;
  }
  if (!deck) {
    if (error) {
      error.textContent = 'Escolha um baralho ou crie um novo.';
      error.hidden = false;
    }
    return;
  }
  const result = addWords(state.anki, deck.id, [
    { word: pending.word, context: pending.context },
  ]);
  state.anki = result.anki;
  state.anki.lastDeckId = deck.id;
  state.ankiDeckId = deck.id;
  const key = pending.word.toLowerCase();
  state.pendingWords = state.pendingWords.filter(
    (item) => item.word.toLowerCase() !== key,
  );
  state.pendingWordKeys.delete(key);
  saveAnkiState();
  const savedCard = (state.anki.cards || []).find(
    (item) => item.deckId === deck.id && item.word.toLowerCase() === key,
  );
  if (savedCard) void ensureAnkiDefinition(savedCard.id);
  if (pending.trigger) {
    pending.trigger.classList.add('is-queued');
    pending.trigger.classList.add('is-saved');
  }
  closeSaveWordDialog();
  toast(
    result.added
      ? `"${pending.word}" salva em "${deck.name}".`
      : `"${pending.word}" já está em "${deck.name}".`,
  );
}

// Confirmation and prompt share one dialog so destructive actions keep the
// app identity instead of the browser chrome.
let confirmPending = null;

function openConfirmDialog(options = {}) {
  const dialog = $('#confirm-dialog');
  if (!dialog) return Promise.resolve(options.input ? null : false);
  const {
    title = 'Confirmar ação',
    message = '',
    detail = '',
    tag = 'atenção',
    confirmLabel = 'Confirmar',
    cancelLabel = 'Cancelar',
    tone = 'default',
    input = null,
  } = options;
  return new Promise((resolve) => {
    confirmPending = { resolve, withInput: Boolean(input) };
    dialog.classList.toggle('is-danger', tone === 'danger');
    setText('#confirm-tag', tag);
    setText('#confirm-title', title);
    setText('#confirm-message', message);
    const detailEl = $('#confirm-detail');
    if (detailEl) {
      detailEl.hidden = !detail;
      detailEl.textContent = detail || '';
    }
    const field = $('#confirm-field');
    const inputEl = $('#confirm-input');
    const hint = $('#confirm-field-hint');
    const error = $('#confirm-field-error');
    if (field) field.hidden = !input;
    if (error) {
      error.hidden = true;
      error.textContent = '';
    }
    if (input && inputEl) {
      setText('#confirm-field-label', input.label || 'Nome');
      inputEl.value = input.value || '';
      inputEl.placeholder = input.placeholder || '';
      inputEl.maxLength = input.maxLength || 60;
      if (hint) {
        hint.hidden = !input.hint;
        hint.textContent = input.hint || '';
      }
    }
    setText('#confirm-cancel', cancelLabel);
    setText('#confirm-ok', confirmLabel);
    if (!dialog.open) dialog.showModal();
    window.setTimeout(() => {
      if (input && inputEl) {
        inputEl.focus();
        inputEl.select();
      } else {
        $('#confirm-ok')?.focus();
      }
    }, 40);
  });
}

function settleConfirmDialog(value) {
  const dialog = $('#confirm-dialog');
  const pending = confirmPending;
  confirmPending = null;
  if (dialog?.open) dialog.close();
  if (!pending) return;
  pending.resolve(pending.withInput ? value : Boolean(value));
}

function submitConfirmDialog() {
  const pending = confirmPending;
  if (!pending) return;
  if (!pending.withInput) {
    settleConfirmDialog(true);
    return;
  }
  const inputEl = $('#confirm-input');
  const value = String(inputEl?.value || '').trim();
  if (!value) {
    const error = $('#confirm-field-error');
    if (error) {
      error.textContent = 'Digite um nome para continuar.';
      error.hidden = false;
    }
    inputEl?.focus();
    return;
  }
  settleConfirmDialog(value);
}

async function deleteAnkiDeck(deckId) {
  const deck = ankiDecks().find((item) => item.id === deckId);
  if (!deck) return;
  const count = (state.anki.cards || []).filter((card) => card.deckId === deck.id).length;
  const ok = await openConfirmDialog({
    title: 'Excluir o baralho?',
    message: `“${deck.name}” e seus ${count} ${count === 1 ? 'cartão' : 'cartões'} serão apagados.`,
    detail: 'Esta ação não pode ser desfeita.',
    tag: 'baralho',
    tone: 'danger',
    confirmLabel: 'Excluir baralho',
  });
  if (!ok) return;
  state.anki.decks = state.anki.decks.filter((item) => item.id !== deck.id);
  state.anki.cards = state.anki.cards.filter((card) => card.deckId !== deck.id);
  state.ankiSelected.clear();
  ensureAnki();
  buildAnkiQueue();
  saveAnkiState();
  renderAnki();
  toast(`Baralho “${deck.name}” excluído.`);
}

async function renameAnkiDeck(deckId) {
  const deck = ankiDecks().find((item) => item.id === deckId);
  if (!deck) return;
  const name = await openConfirmDialog({
    title: 'Renomear baralho',
    message: `Novo nome para “${deck.name}”.`,
    tag: 'baralho',
    confirmLabel: 'Renomear',
    input: { label: 'Nome do baralho', value: deck.name, maxLength: 60 },
  });
  if (typeof name !== 'string') return;
  const clean = name.trim().slice(0, 60);
  if (!clean) return;
  deck.name = clean;
  saveAnkiState();
  renderAnki();
  toast('Baralho renomeado.');
}

function ankiCard(id) {
  return state.anki?.cards.find((card) => card.id === id) || null;
}

function ankiCurrentCard() {
  return ankiCard(state.ankiCurrentId);
}

// The card answer is the English definition. Cards created before definitions
// existed stored the context in `back`, so an identical value means "no answer
// yet" and the definition is fetched on the first reveal.
function ankiPrimaryAnswer(card) {
  const back = String(card?.back || '').trim();
  const context = String(card?.context || '').trim();
  if (!back) return '';
  if (context && back === context) return '';
  return back;
}

async function ensureAnkiDefinition(cardId) {
  const card = ankiCard(cardId);
  if (!card) return;
  if (ankiPrimaryAnswer(card)) return;
  if (state.ankiDefLoading.has(cardId)) return;
  if (state.ankiDefTried.has(cardId)) return;
  state.ankiDefLoading.add(cardId);
  if (state.view === 'anki' && state.ankiCurrentId === cardId) renderAnki();
  try {
    const response = await fetch(`/api/define?word=${encodeURIComponent(card.word)}`, {
      headers: { accept: 'application/json' },
    });
    const data = await response.json().catch(() => null);
    const entry = data?.entry;
    if (!response.ok || !entry?.definition) throw new Error('no-definition');
    const stamp = new Date().toISOString();
    state.anki = {
      ...state.anki,
      cards: (state.anki.cards || []).map((item) =>
        item.id === cardId && !ankiPrimaryAnswer(item)
          ? {
              ...item,
              back: entry.definition,
              phonetic: entry.phonetic || item.phonetic || '',
              partOfSpeech: entry.partOfSpeech || item.partOfSpeech || '',
              definitionSource: entry.source || 'dictionaryapi.dev',
              updatedAt: stamp,
            }
          : item,
      ),
    };
    state.ankiDefTried.delete(cardId);
    store.saveAnki(state.anki);
  } catch {
    state.ankiDefTried.add(cardId);
  } finally {
    state.ankiDefLoading.delete(cardId);
    if (state.view === 'anki') renderAnki();
  }
}

function buildAnkiQueue() {
  ensureAnki();
  const deck = ankiDeck();
  if (!deck) {
    state.ankiQueue = [];
    state.ankiCurrentId = null;
    return;
  }
  const queue = dueCards(state.anki.cards, deck.id, Date.now()).map((card) => card.id);
  state.ankiQueue = queue;
  state.ankiQueueTotal = queue.length;
  state.ankiCurrentId = queue[0] || null;
  state.ankiShowAnswer = false;
}

function ensureAnkiQueue() {
  ensureAnki();
  const deck = ankiDeck();
  const current = ankiCurrentCard();
  if (!deck) return;
  if (!current || current.deckId !== deck.id || current.suspended) {
    const remaining = state.ankiQueue.filter((id) => {
      const card = ankiCard(id);
      return card && card.deckId === deck.id && !card.suspended;
    });
    if (remaining.length) {
      state.ankiQueue = remaining;
      state.ankiCurrentId = remaining[0];
      return;
    }
    buildAnkiQueue();
  }
}

function ankiDeckChips() {
  const compact = (deck) => deckSummary(state.anki?.cards || [], deck.id);
  return `<div class="anki-deck-chips">${ankiDecks()
    .map((deck) => {
      const summary = compact(deck);
      return `<button class="anki-chip ${deck.id === state.ankiDeckId ? 'is-active' : ''}" type="button" data-action="anki-pick-deck" data-deck="${escapeHtml(
        deck.id,
      )}">${escapeHtml(deck.name)} <span>${summary.due}</span></button>`;
    })
    .join('')}</div>`;
}

function ankiCardActions(card) {
  return `<div class="anki-card-actions">
    <button class="text-link" type="button" data-action="anki-edit" data-card="${escapeHtml(card.id)}">editar</button>
    <button class="text-link" type="button" data-action="anki-suspend" data-card="${escapeHtml(card.id)}">${
      card.suspended ? 'reativar' : 'suspender'
    }</button>
    <button class="text-link" type="button" data-action="anki-reset" data-card="${escapeHtml(card.id)}">reiniciar</button>
    <button class="text-link" type="button" data-action="anki-delete" data-card="${escapeHtml(card.id)}">excluir</button>
  </div>`;
}

function ankiDayStrip(summary) {
  return `<div class="anki-day" aria-label="Resumo do baralho">
    <div class="anki-day-stat"><b>${summary.due}</b><span>para revisar</span></div>
    <div class="anki-day-stat"><b>${summary.new}</b><span>novos</span></div>
    <div class="anki-day-stat"><b>${summary.total}</b><span>cartões</span></div>
  </div>`;
}

function renderAnkiReview() {
  const deck = ankiDeck();
  if (!deck) return '<p class="panel-copy">Nenhum baralho. Crie um na aba Baralhos.</p>';
  const summary = deckSummary(state.anki.cards, deck.id);

  if (!state.ankiStarted) {
    const startMessage = state.ankiLastMessage
      ? `<p class="anki-message">${escapeHtml(state.ankiLastMessage)}</p>`
      : '';
    const baseHead = `<div class="anki-review-head">${ankiDeckChips()}</div>
      ${ankiDayStrip(summary)}
      ${startMessage}`;
    if (!summary.due) {
      return `${baseHead}
        <div class="anki-empty">
          <strong>Nada para revisar agora.</strong>
          <p class="panel-copy">Volte quando os cartões vencerem ou adicione palavras depois de um exercício.</p>
          <div class="anki-actions">
            <button class="btn btn-secondary" type="button" data-action="anki-tab" data-tab="cards">Ver cartões</button>
            <button class="btn btn-secondary" type="button" data-action="anki-tab" data-tab="stats">Estatísticas</button>
          </div>
        </div>`;
    }
    return `${baseHead}
      <div class="anki-start">
        <span class="mono-label">revisão do dia</span>
        <h3>${summary.due} ${summary.due === 1 ? 'cartão' : 'cartões'} para revisar</h3>
        <p>As cartas ficam escondidas até você começar. Escolha o baralho acima e siga no seu ritmo.</p>
        <button class="btn btn-primary" type="button" data-action="anki-start">Começar revisão</button>
      </div>`;
  }

  ensureAnkiQueue();
  const card = ankiCurrentCard();
  const total = Math.max(state.ankiQueueTotal || 0, state.ankiQueue.length);
  const remaining = state.ankiQueue.length;
  const done = Math.max(0, total - remaining);
  const position = remaining ? done + 1 : total;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const undo = state.ankiUndo
    ? '<button class="text-link" type="button" data-action="anki-undo">desfazer</button>'
    : '';
  const message = state.ankiLastMessage
    ? `<p class="anki-message">${escapeHtml(state.ankiLastMessage)}</p>`
    : '';
  const head = `<div class="anki-review-head">
      ${ankiDeckChips()}
      ${remaining ? `<span class="anki-queue">${position} de ${total} nesta sessão</span>` : ''}
    </div>
    ${
      remaining
        ? `<div class="anki-queue-bar" role="progressbar" aria-label="Progresso da revisão" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span style="--p:${percent}%"></span></div>`
        : ''
    }
    ${ankiDayStrip(summary)}
    ${message}`;
  if (!card) {
    return `${head}
      <div class="anki-empty">
        <strong>Nada para revisar agora.</strong>
        <p class="panel-copy">Volte quando os cartões vencerem ou adicione palavras depois de um exercício.</p>
        <div class="anki-actions">
          <button class="btn btn-secondary" type="button" data-action="anki-tab" data-tab="cards">Ver cartões</button>
          <button class="btn btn-secondary" type="button" data-action="anki-tab" data-tab="stats">Estatísticas</button>
          ${undo}
        </div>
      </div>`;
  }
  const front = card.front || card.word;
  const answer = ankiPrimaryAnswer(card);
  const contextText = String(card.context || '').trim();
  const definitionLoading = state.ankiDefLoading.has(card.id);
  const definitionFailed = !answer && !definitionLoading && state.ankiDefTried.has(card.id);
  const answerMeta = [card.partOfSpeech, card.phonetic]
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .map((value) => escapeHtml(value))
    .join(' · ');
  const answerHtml = answer
    ? `<p class="anki-definition" lang="en">${escapeHtml(answer)}</p>
       ${answerMeta ? `<p class="anki-definition-meta">${answerMeta}</p>` : ''}`
    : definitionLoading
      ? '<p class="anki-definition is-loading">Buscando a definição em inglês…</p>'
      : `<p class="anki-definition is-missing">${
          definitionFailed
            ? `Não encontrei a definição de “${escapeHtml(card.word)}”.`
            : 'Definição ainda não carregada.'
        }</p>
        <button class="text-link" type="button" data-action="anki-define" data-card="${escapeHtml(
          card.id,
        )}">buscar definição</button>`;
  const originHtml = contextText
    ? `<div class="anki-origin">
        <span class="anki-card-label">de onde veio</span>
        <p class="anki-origin-text" lang="en">“${escapeHtml(contextText)}”</p>
      </div>`
    : '';
  const previews = previewIntervals(card);
  const tags = (card.tags || []).length
    ? `<p class="anki-tags">${card.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join(' ')}</p>`
    : '';
  const showAnswer = Boolean(state.ankiShowAnswer);
  const foot = showAnswer
    ? `<div class="anki-review-tools">${ankiCardActions(card)}${undo}</div>
      <span class="anki-kbd"><kbd>1</kbd>–<kbd>4</kbd> avalia</span>`
    : `<button class="btn btn-primary" type="button" data-action="anki-show">Mostrar resposta</button>
      <button class="text-link" type="button" data-action="anki-suspend" data-card="${escapeHtml(
        card.id,
      )}">suspender</button>
      ${undo}
      <span class="anki-kbd"><kbd>espaço</kbd> mostra</span>`;
  return `${head}
    <section class="anki-card" aria-label="Cartão ${position} de ${total}">
      <div class="anki-card-head">
        <span class="anki-card-label">${showAnswer ? 'verso' : 'frente'}</span>
        <span class="anki-card-meta">${escapeHtml(deck.name)} · ${ankiStateLabel(card)} · ${position} de ${total}</span>
      </div>
      <div class="anki-card-body">
        <p class="anki-front" lang="en"><span data-speak="${escapeHtml(front)}" title="Ouvir">${escapeHtml(
          front,
        )}</span></p>
        ${
          showAnswer
            ? `<div class="anki-back">
                <div class="anki-answer">
                  <span class="anki-card-label">definição</span>
                  ${answerHtml}
                </div>
                ${originHtml}
                ${tags}
              </div>
              <div class="anki-ratings">
                ${previews
                  .map(
                    (item) =>
                      `<button class="anki-rate anki-rate-${item.rating}" type="button" data-action="anki-rate" data-rating="${item.rating}">
                        <span>${item.rating + 1}</span>${escapeHtml(item.label)}<small>${item.interval}</small>
                      </button>`,
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
      <div class="anki-card-foot">${foot}</div>
    </section>`;
}

function renderAnkiDecks() {
  ensureAnki();
  const rows = ankiDecks()
    .map((deck) => {
      const summary = deckSummary(state.anki.cards, deck.id);
      return `<li class="anki-deck-row ${deck.id === state.ankiDeckId ? 'is-active' : ''}">
        <div>
          <strong>${escapeHtml(deck.name)}</strong>
          <small>${summary.due} devidos · ${summary.new} novos · ${summary.total} cartões</small>
        </div>
        <div class="anki-deck-actions">
          <button class="text-link" type="button" data-action="anki-study-deck" data-deck="${escapeHtml(
            deck.id,
          )}">estudar</button>
          <button class="text-link" type="button" data-action="anki-rename-deck" data-deck="${escapeHtml(
            deck.id,
          )}">renomear</button>
          <button class="text-link" type="button" data-action="anki-delete-deck" data-deck="${escapeHtml(
            deck.id,
          )}">excluir</button>
        </div>
      </li>`;
    })
    .join('');
  return `<div class="anki-deck-create">
      <input id="anki-new-deck" type="text" placeholder="nome do novo baralho" aria-label="Nome do novo baralho" />
      <button class="btn btn-secondary" type="button" data-action="anki-create-deck">Criar baralho</button>
    </div>
    <ul class="anki-deck-list">${rows}</ul>
    <div class="anki-actions">
      <button class="text-link" type="button" data-action="anki-export">Exportar baralhos</button>
      <button class="text-link" type="button" data-action="anki-import">Importar baralhos</button>
    </div>`;
}

function ankiStateLabel(card) {
  if (card.suspended) return 'suspenso';
  if (card.state === 'new') return 'novo';
  if (card.state === 'learning' || card.state === 'relearning') return 'aprendendo';
  return 'revisão';
}

function ankiVisibleCards() {
  const deck = ankiDeck();
  if (!deck) return [];
  return searchCards(state.anki.cards, {
    query: state.ankiSearch,
    deckId: deck.id,
  });
}

function ankiDeckCardTotal() {
  const deck = ankiDeck();
  if (!deck) return 0;
  return (state.anki.cards || []).filter((card) => card.deckId === deck.id).length;
}

function ankiCountLabel() {
  const visible = ankiVisibleCards().length;
  const total = ankiDeckCardTotal();
  if (!total) return 'nenhum cartão';
  return visible === total
    ? `${total} ${total === 1 ? 'cartão' : 'cartões'}`
    : `${visible} de ${total}`;
}

function ankiStateClass(card) {
  if (card.suspended) return 'is-suspended';
  if (card.state === 'new') return 'is-new';
  if (card.state === 'learning' || card.state === 'relearning') return 'is-learning';
  return 'is-review';
}

const ANKI_ROW_ICONS = {
  edit: '<path d="M4 20h4.2L20 8.2a2.9 2.9 0 0 0-4.2-4.2L4 15.8V20Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="m13.6 6.4 4 4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  pause: '<path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  play: '<path d="M9 6.2v11.6L18 12 9 6.2Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M4.5 19v-5.2h5.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  trash: '<path d="M5 7h14M10 7V5.2h4V7M7.4 7l.9 12.1h7.4L16.6 7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
};

function ankiRowAction(action, cardId, label, iconName) {
  return `<button class="anki-row-action" type="button" data-action="${action}" data-card="${escapeHtml(
    cardId,
  )}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${
    ANKI_ROW_ICONS[iconName] || ''
  }</svg></button>`;
}

function renderAnkiCardsList() {
  const deck = ankiDeck();
  if (!deck) return '';
  const cards = ankiVisibleCards();
  const total = ankiDeckCardTotal();
  if (!cards.length) {
    const searching = Boolean(state.ankiSearch.trim());
    return `<div class="anki-list-empty">
      <span class="mono-label">${searching ? 'busca' : 'baralho vazio'}</span>
      <strong>${searching ? 'Nenhum cartão encontrado' : 'Nenhum cartão por aqui'}</strong>
      <p>${
        searching
          ? `Nada combina com “${escapeHtml(state.ankiSearch.trim())}”. Tente outra palavra ou limpe a busca.`
          : 'Salve uma palavra durante o ditado ou crie um cartão à mão.'
      }</p>
      ${
        searching
          ? '<button class="btn btn-secondary" type="button" data-action="anki-clear-search">Limpar busca</button>'
          : '<button class="btn btn-primary" type="button" data-action="anki-new-card">Criar cartão</button>'
      }
    </div>`;
  }
  return `<div class="anki-card-list" role="list" aria-label="${total} ${
    total === 1 ? 'cartão' : 'cartões'
  } no baralho">${cards
    .map((card) => {
      const tags = (card.tags || []).slice(0, 3);
      const suspended = card.suspended;
      const selected = state.ankiSelected.has(card.id);
      return `<article class="anki-browser-row ${suspended ? 'is-suspended' : ''} ${
        selected ? 'is-selected' : ''
      }" role="listitem" data-card-id="${escapeHtml(card.id)}">
        <label class="anki-check">
          <input type="checkbox" data-anki-select="${escapeHtml(card.id)}" ${
            selected ? 'checked' : ''
          } aria-label="Selecionar ${escapeHtml(card.word)}" />
          <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
        </label>
        <div class="anki-browser-main">
          <div class="anki-browser-title">
            <strong>${escapeHtml(card.word)}</strong>
            <span class="anki-state-pill ${ankiStateClass(card)}">${ankiStateLabel(card)}</span>
          </div>
          ${
            card.context
              ? `<p class="anki-browser-context">${escapeHtml(card.context)}</p>`
              : ''
          }
          <div class="anki-browser-meta">
            ${[
              dueLabel(card.dueAt),
              (card.reps || 0) > 0
                ? `${card.reps} ${card.reps === 1 ? 'revisão' : 'revisões'}`
                : '',
              (card.lapses || 0) > 0
                ? `${card.lapses} ${card.lapses === 1 ? 'lapso' : 'lapsos'}`
                : '',
              (card.intervalDays || 0) > 0 ? `intervalo ${card.intervalDays}d` : '',
            ]
              .filter(Boolean)
              .map((item) => `<span>${item}</span>`)
              .join('')}
            ${tags
              .map((tag) => `<span class="anki-browser-tag">#${escapeHtml(tag)}</span>`)
              .join('')}
          </div>
        </div>
        <div class="anki-browser-actions">
          ${ankiRowAction('anki-edit', card.id, 'Editar cartão', 'edit')}
          ${ankiRowAction(
            'anki-suspend',
            card.id,
            suspended ? 'Reativar cartão' : 'Suspender cartão',
            suspended ? 'play' : 'pause',
          )}
          ${ankiRowAction('anki-reset', card.id, 'Reiniciar cartão', 'reset')}
          ${ankiRowAction('anki-delete', card.id, 'Excluir cartão', 'trash')}
        </div>
      </article>`;
    })
    .join('')}</div>`;
}

function renderAnkiCards() {
  ensureAnki();
  const deck = ankiDeck();
  const editing = state.ankiEditId
    ? state.ankiEditId === 'new'
      ? { deckId: deck?.id, word: '', context: '', front: '', back: '', tags: [] }
      : ankiCard(state.ankiEditId)
    : null;
  const editorTitle = state.ankiEditId === 'new' ? 'Novo cartão' : 'Editar cartão';
  const editor = editing
    ? `<section class="anki-editor" aria-label="${editorTitle}">
        <div class="anki-editor-head">
          <div>
            <span class="mono-label">${state.ankiEditId === 'new' ? 'novo' : 'edição'}</span>
            <strong>${editorTitle}</strong>
          </div>
          <button class="icon-btn" type="button" data-action="anki-cancel-edit" aria-label="Fechar editor" title="Fechar editor">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
          </button>
        </div>
        <div class="anki-editor-grid">
          <label class="field"><span>Palavra</span><input id="anki-edit-word" type="text" value="${escapeHtml(
            editing.word || '',
          )}" /></label>
          <label class="field"><span>Frente</span><input id="anki-edit-front" type="text" value="${escapeHtml(
            editing.front || '',
          )}" placeholder="padrão: a palavra" /></label>
          <label class="field is-wide"><span>Resposta (definição)</span><input id="anki-edit-back" type="text" value="${escapeHtml(
            ankiPrimaryAnswer(editing) || '',
          )}" placeholder="definição em inglês (automática se vazia)" /></label>
          <label class="field is-wide"><span>Contexto</span><input id="anki-edit-context" type="text" value="${escapeHtml(
            editing.context || '',
          )}" placeholder="frase do vídeo de onde a palavra veio" /></label>
          <label class="field is-wide"><span>Tags</span><input id="anki-edit-tags" type="text" value="${escapeHtml(
            ((editing.tags || []).join(', ')) || '',
          )}" placeholder="separadas por vírgula" /></label>
        </div>
        <div class="anki-editor-actions">
          <button class="btn btn-primary" type="button" data-action="anki-save-card">Salvar cartão</button>
          <button class="text-link" type="button" data-action="anki-cancel-edit">Cancelar</button>
        </div>
      </section>`
    : '';
  return `${ankiDeckChips()}
    <div class="anki-browser-tools">
      <label class="anki-search">
        <svg class="anki-search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="2" /><path d="m16 16 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
        <input id="anki-search" type="search" value="${escapeHtml(
          state.ankiSearch,
        )}" placeholder="Buscar palavra, definição, contexto ou tag" aria-label="Buscar cartões" />
      </label>
      <span class="anki-browser-count" id="anki-browser-count">${ankiCountLabel()}</span>
      <button class="btn btn-secondary anki-new-card" type="button" data-action="anki-new-card">${icon(
        'plus',
      )} Novo cartão</button>
    </div>
    ${editor}
    <div id="anki-card-list">${renderAnkiCardsList()}</div>`;
}

function updateAnkiSearchUi() {
  const list = $('#anki-card-list');
  if (list) list.innerHTML = renderAnkiCardsList();
  const count = $('#anki-browser-count');
  if (count) count.textContent = ankiCountLabel();
}

function renderAnkiStats() {
  ensureAnki();
  const all = state.anki.cards;
  const now = Date.now();
  const totals = {
    total: all.length,
    new: all.filter((card) => card.state === 'new' && !card.suspended).length,
    learning: all.filter(
      (card) => ['learning', 'relearning'].includes(card.state) && !card.suspended,
    ).length,
    review: all.filter((card) => card.state === 'review' && !card.suspended).length,
    suspended: all.filter((card) => card.suspended).length,
    due: all.filter((card) => isDue(card, now)).length,
    mature: all.filter((card) => card.state === 'review' && (card.intervalDays || 0) >= 21).length,
  };
  const reviews = reviewStats(state.anki, { days: 30, now });
  return `<div class="anki-stats-cards">
      <div class="anki-stat-card"><span>Cartões</span><strong>${totals.total}</strong></div>
      <div class="anki-stat-card"><span>Devidos</span><strong>${totals.due}</strong></div>
      <div class="anki-stat-card"><span>Novos</span><strong>${totals.new}</strong></div>
      <div class="anki-stat-card"><span>Retenção</span><strong>${
        reviews.retention === null ? '—' : `${reviews.retention}%`
      }</strong></div>
    </div>
    <div class="anki-stats-block">
      <div class="anki-stats-head">
        <span class="mono-label">por estado</span>
        <span class="mono-label">últimos 30 dias</span>
      </div>
      <div class="anki-stats-grid">
        <div class="anki-stat"><b>${totals.learning}</b><span>aprendendo</span></div>
        <div class="anki-stat"><b>${totals.review}</b><span>em revisão</span></div>
        <div class="anki-stat"><b>${totals.mature}</b><span>maduros</span></div>
        <div class="anki-stat"><b>${totals.suspended}</b><span>suspensos</span></div>
        <div class="anki-stat"><b>${reviews.total}</b><span>revisões no período</span></div>
      </div>
    </div>
    <p class="panel-copy anki-stats-note">A retenção considera “de novo” como perda; os intervalos seguem um SM-2 simplificado com etapas de aprendizado.</p>`;
}

function renderAnki() {
  ensureAnki();
  if (!state.anki) return;
  for (const tab of document.querySelectorAll('.anki-tab')) {
    tab.classList.toggle('is-active', tab.dataset.tab === state.ankiTab);
  }
  const host = $('#anki-body');
  if (!host) return;
  if (state.ankiTab === 'decks') host.innerHTML = renderAnkiDecks();
  else if (state.ankiTab === 'cards') host.innerHTML = renderAnkiCards();
  else if (state.ankiTab === 'stats') host.innerHTML = renderAnkiStats();
  else host.innerHTML = renderAnkiReview();
  enhanceAllSelects(host);
  refreshCustomSelects();
  syncAnkiBulkUi();
}

function openAnki(tab = state.ankiTab) {
  if (state.view !== 'anki') state.ankiReturnView = state.view;
  if (state.view === 'session') {
    if (state.shadow.live.active) stopLiveMicrophone({ silent: true });
    if (state.replayActive) stopListeningReplay({ pause: true });
    if (['playing', 'shadowing'].includes(state.phase)) pausePlayback();
  }
  state.ankiTab = ['review', 'decks', 'cards', 'stats'].includes(tab) ? tab : 'review';
  state.ankiStarted = false;
  state.ankiSelected.clear();
  ensureAnki();
  renderAnki();
  showView('anki');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeAnki() {
  state.ankiSelected.clear();
  syncAnkiBulkUi();
  const target = state.ankiReturnView === 'session' ? 'session' : 'setup';
  if (target === 'session' && !state.transcript) {
    setLoadMode(false);
    renderHome();
    return;
  }
  showView(target);
  if (target === 'setup') {
    setLoadMode(false);
    renderHome();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function rateAnki(rating) {
  const card = ankiCurrentCard();
  if (!card) return;
  const previous = { ...card, tags: [...(card.tags || [])] };
  const previousReviews = state.anki.reviews;
  const previousStats = state.stats;
  const scheduled = rateCard(card, rating, Date.now());
  let anki = {
    ...state.anki,
    cards: state.anki.cards.map((item) => (item.id === card.id ? scheduled : item)),
  };
  anki = logReview(anki, card.id, rating);
  state.anki = anki;
  state.ankiUndo = {
    card: previous,
    reviews: previousReviews,
    stats: previousStats,
    queue: [...state.ankiQueue],
    current: card.id,
    showAnswer: true,
  };
  state.ankiQueue = state.ankiQueue.filter((id) => id !== card.id);
  state.ankiCurrentId = state.ankiQueue[0] || null;
  state.ankiShowAnswer = false;
  state.ankiLastMessage = `${card.word}: ${RATING_LABELS[rating]}`;
  state.stats = addPractice(state.stats, { reviews: 1 });
  store.saveStats(state.stats);
  saveAnkiState();
  renderAnki();
  const next = ankiCurrentCard();
  if (next) void ensureAnkiDefinition(next.id);
}

function undoAnki() {
  if (!state.ankiUndo) return;
  const { card, reviews, stats, queue, current, showAnswer } = state.ankiUndo;
  state.anki = {
    ...state.anki,
    reviews,
    cards: state.anki.cards.map((item) => (item.id === card.id ? card : item)),
  };
  if (stats) {
    state.stats = stats;
    store.saveStats(state.stats);
  }
  state.ankiQueue = queue;
  state.ankiCurrentId = current;
  state.ankiShowAnswer = showAnswer;
  state.ankiUndo = null;
  saveAnkiState();
  renderAnki();
}

function toggleAnkiSuspend(cardId) {
  state.anki = {
    ...state.anki,
    cards: state.anki.cards.map((card) =>
      card.id === cardId ? { ...card, suspended: !card.suspended } : card,
    ),
  };
  state.ankiQueue = state.ankiQueue.filter((id) => {
    const card = ankiCard(id);
    return card && !card.suspended;
  });
  if (!ankiCard(state.ankiCurrentId) || ankiCard(state.ankiCurrentId)?.suspended) {
    state.ankiCurrentId = state.ankiQueue[0] || null;
  }
  saveAnkiState();
  renderAnki();
}

function resetAnkiCard(cardId) {
  state.anki = {
    ...state.anki,
    cards: state.anki.cards.map((card) =>
      card.id === cardId
        ? {
            ...card,
            state: 'new',
            dueAt: new Date().toISOString(),
            intervalDays: 0,
            ease: 2.5,
            reps: 0,
            lapses: 0,
            step: 0,
            suspended: false,
            lastReviewedAt: null,
          }
        : card,
    ),
  };
  saveAnkiState();
  if (state.ankiTab === 'review') buildAnkiQueue();
  renderAnki();
}

async function deleteAnkiCard(cardId) {
  const card = ankiCard(cardId);
  if (!card) return;
  const ok = await openConfirmDialog({
    title: 'Excluir este cartão?',
    message: `“${card.word}” sai do baralho e não pode ser recuperado.`,
    detail: card.context ? `Contexto: “${card.context}”` : '',
    tag: 'cartão',
    tone: 'danger',
    confirmLabel: 'Excluir cartão',
  });
  if (!ok) return;
  state.anki = {
    ...state.anki,
    cards: state.anki.cards.filter((item) => item.id !== cardId),
  };
  state.ankiSelected.delete(cardId);
  state.ankiQueue = state.ankiQueue.filter((id) => id !== cardId);
  if (state.ankiCurrentId === cardId) state.ankiCurrentId = state.ankiQueue[0] || null;
  saveAnkiState();
  renderAnki();
  toast(`Cartão “${card.word}” excluído.`);
}

function ankiSelectedCards() {
  const ids = state.ankiSelected;
  return (state.anki?.cards || []).filter((card) => ids.has(card.id));
}

function syncAnkiBulkUi() {
  const bar = $('#anki-bulk');
  if (!bar) return;
  const count = state.ankiSelected.size;
  bar.hidden = count === 0;
  document.body.classList.toggle('has-anki-bulk', count > 0);
  if (!count) return;
  setText('#anki-bulk-count', String(count));
  const visible = ankiVisibleCards();
  const allVisible =
    visible.length > 0 && visible.every((card) => state.ankiSelected.has(card.id));
  const selectAll = $('#anki-select-all');
  if (selectAll) {
    selectAll.textContent = allVisible
      ? 'Limpar seleção'
      : `Selecionar todos (${visible.length})`;
  }
  const selected = ankiSelectedCards();
  const suspend = bar.querySelector('[data-action="anki-bulk-suspend"]');
  const reactivate = bar.querySelector('[data-action="anki-bulk-reactivate"]');
  if (suspend) suspend.disabled = selected.every((card) => card.suspended);
  if (reactivate) reactivate.disabled = selected.every((card) => !card.suspended);
}

function toggleAnkiSelectAll() {
  const visible = ankiVisibleCards();
  const allVisible =
    visible.length > 0 && visible.every((card) => state.ankiSelected.has(card.id));
  if (allVisible) {
    state.ankiSelected.clear();
  } else {
    visible.forEach((card) => state.ankiSelected.add(card.id));
  }
  for (const row of document.querySelectorAll('.anki-browser-row[data-card-id]')) {
    const selected = state.ankiSelected.has(row.dataset.cardId);
    row.classList.toggle('is-selected', selected);
    const box = row.querySelector('[data-anki-select]');
    if (box) box.checked = selected;
  }
  syncAnkiBulkUi();
}

function ankiBulkSuspend(suspend) {
  const ids = new Set(state.ankiSelected);
  if (!ids.size) return;
  const count = ids.size;
  state.anki = {
    ...state.anki,
    cards: state.anki.cards.map((card) =>
      ids.has(card.id) ? { ...card, suspended: suspend } : card,
    ),
  };
  state.ankiQueue = state.ankiQueue.filter((id) => {
    const card = ankiCard(id);
    return card && !card.suspended;
  });
  if (!ankiCard(state.ankiCurrentId) || ankiCard(state.ankiCurrentId)?.suspended) {
    state.ankiCurrentId = state.ankiQueue[0] || null;
  }
  state.ankiSelected.clear();
  saveAnkiState();
  renderAnki();
  toast(
    `${count} ${count === 1 ? 'cartão' : 'cartões'} ${suspend ? 'suspensos' : 'reativados'}.`,
  );
}

function ankiBulkReset() {
  const ids = new Set(state.ankiSelected);
  if (!ids.size) return;
  const count = ids.size;
  const now = new Date().toISOString();
  state.anki = {
    ...state.anki,
    cards: state.anki.cards.map((card) =>
      ids.has(card.id)
        ? {
            ...card,
            state: 'new',
            dueAt: now,
            intervalDays: 0,
            ease: 2.5,
            reps: 0,
            lapses: 0,
            step: 0,
            suspended: false,
            lastReviewedAt: null,
            updatedAt: now,
          }
        : card,
    ),
  };
  state.ankiSelected.clear();
  saveAnkiState();
  if (state.ankiTab === 'review') buildAnkiQueue();
  renderAnki();
  toast(`${count} ${count === 1 ? 'cartão reiniciado' : 'cartões reiniciados'}.`);
}

async function ankiBulkDelete() {
  const selected = ankiSelectedCards();
  if (!selected.length) return;
  const words = selected.map((card) => card.word);
  const preview =
    words
      .slice(0, 4)
      .map((word) => `“${word}”`)
      .join(', ') + (words.length > 4 ? ` e mais ${words.length - 4}` : '');
  const ok = await openConfirmDialog({
    title: `Excluir ${selected.length} ${selected.length === 1 ? 'cartão' : 'cartões'}?`,
    message: `${preview}.`,
    detail: 'Esta ação não pode ser desfeita.',
    tag: 'excluir',
    tone: 'danger',
    confirmLabel: 'Excluir selecionados',
  });
  if (!ok) return;
  const ids = new Set(selected.map((card) => card.id));
  state.anki = {
    ...state.anki,
    cards: state.anki.cards.filter((card) => !ids.has(card.id)),
  };
  state.ankiQueue = state.ankiQueue.filter((id) => !ids.has(id));
  if (ids.has(state.ankiCurrentId)) state.ankiCurrentId = state.ankiQueue[0] || null;
  state.ankiSelected.clear();
  saveAnkiState();
  renderAnki();
  toast(`${ids.size} ${ids.size === 1 ? 'cartão excluído' : 'cartões excluídos'}.`);
}

function createAnkiDeckFromInput() {
  const input = $('#anki-new-deck');
  const name = input?.value?.trim();
  if (!name) {
    toast('Dê um nome ao baralho.', 'warn');
    input?.focus();
    return;
  }
  const deck = createDeck(name);
  state.anki.decks.push(deck);
  state.anki.lastDeckId = deck.id;
  state.ankiDeckId = deck.id;
  saveAnkiState();
  renderAnki();
}

function startAnkiEditor(cardId = 'new') {
  state.ankiEditId = cardId;
  state.ankiTab = 'cards';
  renderAnki();
}

function saveAnkiEditor() {
  ensureAnki();
  const word = $('#anki-edit-word')?.value?.trim() || '';
  const front = $('#anki-edit-front')?.value?.trim() || '';
  const back = $('#anki-edit-back')?.value?.trim() || '';
  const context = $('#anki-edit-context')?.value?.trim() || '';
  const tags = ($('#anki-edit-tags')?.value || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  if (!word) {
    toast('A palavra é obrigatória.', 'warn');
    $('#anki-edit-word')?.focus();
    return;
  }
  if (state.ankiEditId === 'new') {
    const deck = ankiDeck();
    const card = createCard({ deckId: deck.id, word, context, front, back, tags });
    if (!card) return;
    state.anki.cards.push(card);
    if (!back) void ensureAnkiDefinition(card.id);
  } else {
    state.anki = {
      ...state.anki,
      cards: state.anki.cards.map((card) =>
        card.id === state.ankiEditId
          ? {
              ...card,
              word,
              key: word.toLowerCase(),
              front: front || word,
              back: back || context || card.back,
              context,
              tags,
              updatedAt: new Date().toISOString(),
            }
          : card,
      ),
    };
  }
  state.ankiEditId = null;
  saveAnkiState();
  renderAnki();
}

function exportAnki() {
  const payload = {
    app: 'echo-lab-anki',
    version: 1,
    exportedAt: new Date().toISOString(),
    anki: state.anki,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'echo-anki.json';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Baralhos exportados.');
}

async function importAnkiFile(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const source = data?.anki || data;
    if (!Array.isArray(source?.decks) || !Array.isArray(source?.cards)) throw new Error('formato');
    let anki = state.anki;
    const names = new Set(anki.decks.map((deck) => deck.name.toLowerCase()));
    const deckMap = new Map();
    for (const deck of source.decks) {
      let name = String(deck.name || 'Baralho importado');
      if (names.has(name.toLowerCase())) name = `${name} (importado)`;
      const created = createDeck(name);
      names.add(name.toLowerCase());
      deckMap.set(deck.id, created.id);
      anki.decks.push(created);
    }
    for (const card of source.cards) {
      const deckId = deckMap.get(card.deckId);
      if (!deckId) continue;
      anki.cards.push({
        ...card,
        id: `${card.id || 'card'}_${Math.random().toString(36).slice(2, 6)}`,
        deckId,
      });
    }
    state.anki = anki;
    saveAnkiState();
    renderAnki();
    toast('Baralhos importados.');
  } catch {
    toast('Arquivo de baralhos inválido.', 'warn');
  }
}


function renderProgressDialog() {
  const host = $('#progress-body');
  if (!host) return;
  const summary = summarizeStats(state.stats, { days: 84 });
  const hardWords = [...(state.anki?.cards || [])]
    .filter((card) => (card.lapses || 0) > 0 || card.state === 'relearning')
    .sort((a, b) => Number(b.lapses || 0) - Number(a.lapses || 0))
    .slice(0, 6);
  host.innerHTML = `
    <div class="progress-cards">
      <div class="progress-card"><span>Tempo</span><strong>${
        summary.minutes >= 1 ? `${summary.minutes} min` : `${summary.seconds}s`
      }</strong></div>
      <div class="progress-card"><span>Trechos</span><strong>${summary.segments}</strong></div>
      <div class="progress-card"><span>Precisão</span><strong>${summary.accuracy === null ? '—' : `${summary.accuracy}%`}</strong></div>
      <div class="progress-card"><span>Sequência</span><strong>${summary.streak} d</strong></div>
    </div>
    ${renderContributionGrid(summary.series, { streak: summary.streak })}
    <p class="hint">${summary.reviews} revis${summary.reviews === 1 ? 'ão' : 'ões'} no Anki nos últimos 84 dias.</p>
    <div class="progress-panel">
      <span class="mono-label">palavras que mais pedem atenção</span>
      ${
        hardWords.length
          ? `<ul class="progress-words">${hardWords
              .map(
                (entry) =>
                  `<li><strong>${escapeHtml(entry.word)}</strong><span>${entry.lapses || 0} esquecimento${
                    (entry.lapses || 0) === 1 ? '' : 's'
                  }</span></li>`,
              )
              .join('')}</ul>`
          : '<p class="panel-copy">Ainda sem palavras no Anki. Finalize um exercício para adicionar.</p>'
      }
    </div>`;
}

function openProgress() {
  $('#notebook-dialog')?.close();
  $('#settings-dialog')?.close();
  renderProgressDialog();
  const dialog = $('#progress-dialog');
  if (dialog && !dialog.open) dialog.showModal();
}

// --------------------------------------------------------------- diagnostics

function diagnosticRow(label, ok, detail) {
  return `<div class="diag-row"><span>${label}</span><strong class="diag-${ok ? 'ok' : 'warn'}">${
    ok ? 'ok' : 'atenção'
  }</strong><small>${escapeHtml(detail || '')}</small></div>`;
}

async function renderDiagnostics() {
  const host = $('#diagnostics-body');
  if (!host) return;
  host.innerHTML = '<p class="panel-copy">Verificando microfone e reconhecimento…</p>';
  const permission = await queryMicPermission();
  const probe = await probeLiveSpeech(state.shadow.live.lang || 'en-US');
  let deviceCount = 0;
  try {
    const devices = await navigator.mediaDevices?.enumerateDevices?.();
    deviceCount = (devices || []).filter((device) => device.kind === 'audioinput').length;
  } catch {
    deviceCount = 0;
  }
  const rows = [
    diagnosticRow('Contexto seguro', window.isSecureContext, window.isSecureContext ? 'localhost/HTTPS' : 'use localhost ou HTTPS'),
    diagnosticRow('Microfone no navegador', Boolean(navigator.mediaDevices?.getUserMedia), 'getUserMedia'),
    diagnosticRow('Permissão do microfone', permission === 'granted', permission),
    diagnosticRow('Dispositivos de áudio', deviceCount > 0, deviceCount ? `${deviceCount} entrada(s)` : 'nenhuma entrada encontrada'),
    diagnosticRow('Gravação local', isRecordingSupported(), 'MediaRecorder'),
    diagnosticRow('Reconhecimento de fala', probe.supported, probe.supported ? 'Web Speech API' : 'indisponível'),
    diagnosticRow(
      'Reconhecimento no dispositivo',
      probe.onDevice === 'available',
      probe.onDevice === 'available' ? 'pronto' : probe.onDevice,
    ),
    diagnosticRow('Conexão', navigator.onLine, navigator.onLine ? 'online' : 'offline'),
  ];
  host.innerHTML = `<div class="diag-list">${rows.join('')}</div>
    <div class="diag-meter"><span id="diag-level"></span></div>
    <p class="hint" id="diag-status">O teste abre o microfone por alguns segundos e descarta o áudio; nada é enviado pelo app.</p>`;
}

async function testMicrophone() {
  if (state.shadow.live.micOn || state.recording) {
    setText('#diag-status', 'Pare o microfone ou a gravação ao vivo antes de testar.');
    return;
  }
  const meter = $('#diag-level');
  if (!navigator.mediaDevices?.getUserMedia) {
    setText('#diag-status', 'Este navegador não expõe o microfone.');
    return;
  }
  setText('#diag-status', 'Testando o microfone por 4 segundos…');
  let stream;
  let context;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    context = new (window.AudioContext || window.webkitAudioContext)();
    await context.resume?.();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const buffer = new Uint8Array(analyser.frequencyBinCount);
    const started = Date.now();
    const loop = () => {
      if (!meter) return;
      analyser.getByteTimeDomainData(buffer);
      let peak = 0;
      for (const value of buffer) peak = Math.max(peak, Math.abs(value - 128));
      meter.style.setProperty('--level', `${Math.min(100, Math.round((peak / 64) * 100))}%`);
      if (Date.now() - started < 4000) requestAnimationFrame(loop);
    };
    loop();
  } catch {
    setText('#diag-status', 'Não foi possível abrir o microfone.');
  } finally {
    window.setTimeout(async () => {
      for (const track of stream?.getTracks?.() || []) track.stop();
      try {
        await context?.close?.();
      } catch {
        // Ignore.
      }
      setText('#diag-status', 'Teste concluído. A gravação local continua disponível.');
    }, 4200);
  }
}

// ----------------------------------------------------------- print/import

function printReport() {
  if (!state.history.length) {
    toast('Ainda não há trechos para imprimir.', 'warn');
    return;
  }
  const host = $('#print-report');
  if (!host) return;
  const average = Math.round(
    state.history.reduce((sum, item) => sum + (item.accuracy || 0), 0) / state.history.length,
  );
  host.innerHTML = `
    <header class="print-head">
      <span class="print-brand">echo/lab</span>
      <h1>${escapeHtml(state.transcript?.title || 'Sessão')}</h1>
      <p>${escapeHtml(state.transcript?.author || '')} · ${escapeHtml(
        modeLabel(),
      )} · intervalo ${state.settings.intervalSec}s</p>
      <p>${state.history.length} trecho${state.history.length === 1 ? '' : 's'} · média ${average}% · ${new Date().toLocaleDateString('pt-BR')}</p>
    </header>
    <ol class="print-list">
      ${state.history
        .map(
          (item) => `<li>
            <span class="print-index">#${String(item.index + 1).padStart(2, '0')}</span>
            <div>
              <p class="print-ref">${escapeHtml(item.refText || '')}</p>
              <p class="print-answer">${escapeHtml(item.answer || '')}</p>
              <small>${formatPrecise(item.startMs)} → ${formatPrecise(item.endMs)} · ${
                item.result ? `${Math.round(item.result.accuracy)}%` : 'sem nota'
              }</small>
            </div>
          </li>`,
        )
        .join('')}
    </ol>`;
  document.body.classList.add('is-printing');
  window.print();
  window.setTimeout(() => document.body.classList.remove('is-printing'), 1200);
}

async function importSessionFile(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data?.app !== 'echo-lab' || !data.video?.id || !Array.isArray(data.history)) {
      throw new Error('formato');
    }
    if (Array.isArray(data.notebook)) {
      ensureAnki();
      const deck = ankiDeck();
      if (deck) {
        const imported = addWords(state.anki, deck.id, data.notebook);
        state.anki = imported.anki;
        saveAnkiState();
      }
    }
    store.saveStoredSession({
      videoId: data.video.id,
      title: data.video.title || data.video.id,
      author: data.video.author || '',
      trackKey: data.video.track?.key || null,
      settings: data.settings || normalizeSettings(null),
      positionMs: data.settings?.startMs || data.history[data.history.length - 1]?.endMs || 0,
      history: data.history,
      ended: false,
      createdAt: new Date().toISOString(),
    });
    renderResumeBlock();
    renderHome();
    $('#history-dialog')?.close();
    toast('Sessão importada. Use Continuar na tela inicial.');
  } catch {
    toast('Arquivo inválido. Use o JSON exportado pelo Echo Lab.', 'warn');
  }
}


async function requestExitSession() {
  if (state.view !== 'session') return;
  if (state.history.length > 0 && state.phase !== 'done') {
    const ok = await openConfirmDialog({
      title: 'Encerrar a sessão?',
      message: 'O histórico do que você já praticou continua salvo neste navegador.',
      tag: 'sessão',
      confirmLabel: 'Encerrar sessão',
      cancelLabel: 'Continuar praticando',
    });
    if (!ok) return;
  }
  exitSession();
}

function exitSession() {
  if (state.view !== 'session') return;
  if (state.replayActive) stopListeningReplay({ pause: true });
  $('#settings-dialog')?.close();
  $('#help-dialog')?.close();
  $('#history-dialog')?.close();
  $('#notebook-dialog')?.close();
  $('#progress-dialog')?.close();
  $('#diagnostics-dialog')?.close();
  stopSmartSession({ silent: true });
  state.focusMode = false;
  syncFocusUi();
  stopSpeech();
  stopTick();
  state.lineReview = null;
  state.clipReview = null;
  stopVoiceTry({ silent: true });
  hideSelectionButton();
  if (state.selectionTimer) {
    window.clearInterval(state.selectionTimer);
    state.selectionTimer = null;
  }
  clearLineReviewTimer();
  stopLiveShadowing({ silent: true });
  stopRecording({ silent: true, discard: true });
  state.player?.pause();
  state.player?.destroy();
  state.player = null;
  state.playerReady = false;
  if (state.shadow.audioUrl) {
    URL.revokeObjectURL(state.shadow.audioUrl);
    state.shadow.audioUrl = '';
  }
  state.phase = 'idle';
  state.transcript = null;
  state.startInfo = null;
  state.history = [];
  state.result = null;
  state.answer = '';
  state.segment.reference = null;
  stopRoleplayListening();
  state.roleplay = emptyRoleplay();
  state.sessionCreatedAt = null;
  setLoadMode(false);
  applySettingsToForm();
  renderResumeBlock();
  renderRecentBlock();
  renderHome();
  clearUrlError();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// -------------------------------------------------------------- settings UI

function openSettings() {
  const dialog = $('#settings-dialog');
  if (!dialog || dialog.open) return;
  syncIntervalUi(state.settings.intervalSec);
  const settingsMode = $(`input[name="settings-mode"][value="${state.settings.mode}"]`);
  if (settingsMode) settingsMode.checked = true;
  const snap = $('#settings-snap');
  if (snap) snap.checked = state.settings.snap;
  const sound = $('#settings-sound');
  if (sound) sound.checked = state.settings.sound;
  dialog.showModal();
}

function handleVisibilityChange() {
  if (document.hidden) {
    const liveShadowing = state.phase === 'shadowing' && state.shadow.live.active;
    if (['playing', 'shadowing'].includes(state.phase) || state.replayActive) {
      if (liveShadowing) {
        stopLiveMicrophone({ silent: true });
        state.shadow.live.paused = true;
      }
      pausePlayback();
      if (state.phase === 'paused') {
        state.pausedReason = 'hidden';
        renderPanel();
      }
      toast(
        liveShadowing
          ? 'Shadowing pausado e microfone desligado enquanto você está fora.'
          : 'Sessão pausada para não cortar enquanto você está fora.',
        'warn',
      );
    }
  }
}

// -------------------------------------------------------------------- events

function bindEvents() {
  $('#setup-form')?.addEventListener('submit', handleLoadSubmit);
  $('#interval')?.addEventListener('input', (event) => {
    syncIntervalUi(event.target.value);
  });
  $('#video-url')?.addEventListener('input', clearUrlError);
  $('#start-time')?.addEventListener('input', clearUrlError);
  $('#mute-btn')?.addEventListener('click', () => {
    if (!state.player) return;
    if (state.player.isMuted() || Number(state.settings.volume) === 0) {
      state.settings.volume = state.lastVolume || 100;
      state.player.setVolume(state.settings.volume);
      state.player.unmute();
    } else {
      state.lastVolume = Number(state.settings.volume) || 100;
      state.player.mute();
    }
    persistSettings();
    syncVolumeUi();
  });
  $('#volume-range')?.addEventListener('input', (event) => {
    const volume = clamp(Number(event.target.value) || 0, 0, 100);
    state.settings.volume = volume;
    if (volume > 0) state.lastVolume = volume;
    if (state.playerReady) {
      state.player.setVolume(volume);
      if (volume > 0 && state.player.isMuted()) state.player.unmute();
    }
    persistSettings();
    syncVolumeUi();
  });
  $('#practice-panel')?.addEventListener('input', (event) => {
    if (event.target?.id === 'roleplay-answer') {
      state.roleplay.reply = event.target.value;
      return;
    }
    if (event.target?.id === 'answer-input') {
      state.answer = event.target.value;
      updateAnswerCount();
      return;
    }
    const clozeInput = event.target?.closest?.('[data-cloze-start]');
    if (clozeInput) {
      state.segment.clozeAnswers[clozeInput.dataset.clozeStart] = clozeInput.value;
      updateAnswerCount();
    }
  });
  $('#import-session')?.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    void importSessionFile(file);
    event.target.value = '';
  });
  $('#anki-import')?.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    void importAnkiFile(file);
    event.target.value = '';
  });
  $('#anki-body')?.addEventListener('input', (event) => {
    if (event.target?.id !== 'anki-search') return;
    state.ankiSearch = event.target.value;
    state.ankiSelected.clear();
    updateAnkiSearchUi();
    syncAnkiBulkUi();
  });
  $('#anki-body')?.addEventListener('change', (event) => {
    const box = event.target?.closest?.('[data-anki-select]');
    if (!box) return;
    const cardId = box.dataset.ankiSelect;
    if (box.checked) state.ankiSelected.add(cardId);
    else state.ankiSelected.delete(cardId);
    box.closest('.anki-browser-row')?.classList.toggle('is-selected', box.checked);
    syncAnkiBulkUi();
  });
  $('#anki-body')?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    const target = event.target;
    if (target?.id === 'anki-new-deck') {
      event.preventDefault();
      createAnkiDeckFromInput();
      return;
    }
    if (target?.id === 'anki-search') {
      event.preventDefault();
      state.ankiSearch = target.value;
      updateAnkiSearchUi();
      return;
    }
    if (target?.id?.startsWith?.('anki-edit-')) {
      event.preventDefault();
      saveAnkiEditor();
    }
  });
  $('#anki-view')?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAnki();
      return;
    }
    if (state.ankiTab !== 'review' || !state.ankiStarted) return;
    const tag = event.target?.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tag)) return;
    if (!state.ankiShowAnswer && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      state.ankiShowAnswer = true;
      const current = ankiCurrentCard();
      if (current) void ensureAnkiDefinition(current.id);
      renderAnki();
      return;
    }
    if (state.ankiShowAnswer && /^[1-4]$/.test(event.key)) {
      event.preventDefault();
      rateAnki(Number(event.key) - 1);
      return;
    }
    if (event.key.toLowerCase() === 'u') {
      event.preventDefault();
      undoAnki();
    }
  });
  for (const selector of ['#note-word', '#note-context']) {
    $(selector)?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      addNotebookWord();
    });
  }
  $('#practice-panel')?.addEventListener('keydown', (event) => {
    if (event.target?.id === 'roleplay-answer') {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        submitRoleplay();
      }
      return;
    }
    const clozeInput = event.target?.closest?.('[data-cloze-start]');
    if (event.target?.id !== 'answer-input' && !clozeInput) return;
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      if (state.phase === 'answering') {
        event.preventDefault();
        submitAnswer();
      } else if (state.phase === 'playing') {
        event.preventDefault();
        toast('Aguarde a pausa automática para enviar. O texto já está guardado.', 'warn');
      }
    }
  });
  document.addEventListener('keydown', handleGlobalKeydown);
  document.addEventListener('click', handleDelegatedClick);
  let selectionCheckTimer = null;
  const scheduleSelectionCheck = (delay = 0) => {
    window.clearTimeout(selectionCheckTimer);
    selectionCheckTimer = window.setTimeout(updateSelectionButton, delay);
  };
  document.addEventListener('mouseup', () => scheduleSelectionCheck(0));
  document.addEventListener('selectionchange', () => scheduleSelectionCheck(120));
  document.addEventListener('keyup', (event) => {
    if (event.key === 'Shift' || event.key.startsWith('Arrow')) scheduleSelectionCheck(0);
  });
  window.addEventListener('scroll', hideSelectionButton, { passive: true });
  let ttsNoticeAt = 0;
  window.addEventListener('echo:tts-status', (event) => {
    if (event.detail?.status !== 'loading') return;
    if (Date.now() - ttsNoticeAt < 6000) return;
    ttsNoticeAt = Date.now();
    toast('Gerando voz com Kokoro…', '');
  });
  document.addEventListener('change', handleDelegatedChange);
  document.addEventListener('pointerover', handleWordMenuPointer);
  document.addEventListener('focusin', handleWordMenuFocus);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  $('#settings-dialog')?.addEventListener('close', syncSettingsDialog);
  $('#confirm-dialog')?.addEventListener('close', () => {
    if (!confirmPending) return;
    const pending = confirmPending;
    confirmPending = null;
    pending.resolve(pending.withInput ? null : false);
  });
  $('#confirm-dialog')?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    if (event.target?.id !== 'confirm-input') return;
    event.preventDefault();
    submitConfirmDialog();
  });
  $('#confirm-input')?.addEventListener('input', () => {
    const error = $('#confirm-field-error');
    if (error) error.hidden = true;
  });
  $('#pov-body')?.addEventListener('input', (event) => {
    if (event.target?.id === 'pov-rewrite-input') {
      state.pov.rewriteAnswer = event.target.value;
    }
  });
  $('#save-word-dialog')?.addEventListener('close', () => {
    state.saveWord = null;
  });
  $('#save-word-new-deck')?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    confirmSaveWord();
  });
  window.addEventListener('beforeunload', () => {
    if (state.view === 'session') saveStored();
  });
}

function syncSettingsDialog() {
  const interval = clamp(
    Number($('#settings-interval')?.value) || state.settings.intervalSec,
    4,
    60,
  );
  const mode = normalizeMode(
    $('input[name="settings-mode"]:checked')?.value,
  );
  const snap = Boolean($('#settings-snap')?.checked);
  const sound = Boolean($('#settings-sound')?.checked);
  state.settings.intervalSec = interval;
  state.settings.mode = mode;
  state.settings.snap = snap;
  state.settings.sound = sound;
  persistSettings();
  applySettingsToForm();
  setText('#mode-label', modeLabel());
}

function handleGlobalKeydown(event) {
  if (event.defaultPrevented) return;
  if (state.view === 'anki' || state.view === 'discover' || state.view === 'pov') return;
  const tag = event.target?.tagName;
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);
  if (typing) return;
  if (document.querySelector('dialog[open]')) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === ' ') {
    const focused = document.activeElement;
    if (focused && ['BUTTON', 'A'].includes(focused.tagName)) return;
    event.preventDefault();
    togglePlay();
    return;
  }
  if (event.key.toLowerCase() === 'r' && state.view === 'session') {
    event.preventDefault();
    replaySegment();
    return;
  }
  if (event.key.toLowerCase() === 'n' && state.view === 'session') {
    if (['answering', 'reviewing'].includes(state.phase)) {
      event.preventDefault();
      nextSegment();
    }
    return;
  }
  if (event.key.toLowerCase() === 'f' && state.view === 'session') {
    event.preventDefault();
    toggleFocusMode();
    return;
  }
  if (
    event.key.toLowerCase() === 'm' &&
    state.view === 'session' &&
    state.shadow.live.active &&
    !['answering', 'reviewing', 'done'].includes(state.phase)
  ) {
    event.preventDefault();
    if (state.shadow.live.micOn) stopLiveMicrophone({ manual: true });
    else void startLiveMicrophone();
    return;
  }
  if (event.key === '?') {
    event.preventDefault();
    openHelp();
  }
  if (event.key === 'Escape') {
    const dialog = $('#settings-dialog');
    if (dialog?.open) dialog.close();
    if (state.focusMode) toggleFocusMode(false);
  }
}

function startSessionFromSetup({ smart = false } = {}) {
  if (state.sessionStarting) return;
  state.sessionStarting = true;
  state.settings = readFormSettings();
  if (smart) startSmartSession();
  persistSettings();
  renderResumeBlock();
  unlockAudio();
  if (state.settings.mode === 'shadowing') {
    const live = state.shadow.live;
    live.micManualOff = false;
    live.permissionWarned = false;
    void (async () => {
      try {
        await probeSpeechSupport();
        if (!live.supported) {
          if (!live.permissionWarned) {
            live.permissionWarned = true;
            toast(micPermissionMessage(), 'warn');
          }
          return;
        }
        const granted = await ensureLiveMicPermission({ prompt: true });
        if (!granted) {
          if (!live.permissionWarned) {
            live.permissionWarned = true;
            toast(micPermissionMessage(), 'warn');
          }
          return;
        }
        await enterSession(smart ? { autoStart: true } : { prime: true });
      } finally {
        state.sessionStarting = false;
      }
    })();
    return;
  }
  void enterSession(smart ? { autoStart: true } : { prime: true }).finally(() => {
    state.sessionStarting = false;
  });
}

const DISCOVER_TTL_MS = 6 * 60 * 60 * 1000;

function needsRecommendations() {
  const rec = state.profile.recommendations;
  if (!rec?.items?.length) return true;
  if ((rec.version || 0) < 2) return true;
  if (Date.now() - (rec.at || 0) > DISCOVER_TTL_MS) return true;
  return (state.profile.updatedAt || 0) > (rec.at || 0);
}

function discoverContext() {
  const rec = state.profile.recommendations || {};
  const items = (rec.items || []).map((item) => ({
    ...item,
    url: item.url || contentSearchUrl(item),
  }));
  return {
    profile: {
      hasData: hasProfileData(state.profile),
      words: profileWords(state.profile, 8).map((item) => ({
        word: item.word,
        misses: item.misses,
      })),
      focus: profileFocus(state.profile, 4),
      segments: state.profile.segments,
      roleplay: state.profile.roleplay,
    },
    recommendations: { ...rec, items },
    status:
      state.discoverStatus === 'idle' && items.length ? 'done' : state.discoverStatus,
    error: state.discoverError,
    aiEnabled: Boolean(state.ai.enabled),
  };
}

function renderDiscoverView() {
  const host = $('#discover-body');
  if (!host) return;
  host.innerHTML = renderDiscover(discoverContext());
}

async function resolveSuggestionLinks(items) {
  if (!Array.isArray(items) || !items.length) return items;
  try {
    const response = await fetch('/api/resolve', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        items: items.map((item) => ({
          kind: item.kind,
          title: item.title,
          query: item.query,
          source: item.source,
          reason: item.reason,
        })),
      }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.ok) return items;
    const normalized = normalizeSuggestions({ summary: '', items: data.items });
    return normalized?.items?.length ? normalized.items : items;
  } catch {
    return items;
  }
}

async function applyLocalSuggestions(error) {
  const local = localSuggestions(state.profile);
  if (local) {
    const items = await resolveSuggestionLinks(local.items);
    state.profile.recommendations = {
      version: 2,
      at: Date.now(),
      source: 'local',
      summary: local.summary,
      items,
    };
    state.discoverStatus = 'fallback';
    state.discoverError = error || '';
    saveProfile();
  } else {
    state.discoverStatus = 'error';
    state.discoverError = error || 'Ainda não há dados suficientes para sugerir conteúdo.';
  }
  renderDiscoverView();
}

async function requestRecommendations() {
  if (!hasProfileData(state.profile)) {
    state.discoverStatus = 'idle';
    renderDiscoverView();
    return;
  }
  if (state.discoverStatus === 'loading') return;
  state.discoverStatus = 'loading';
  state.discoverError = '';
  renderDiscoverView();

  if (!state.ai.enabled) {
    await applyLocalSuggestions('IA desligada neste servidor.');
    return;
  }

  try {
    const response = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ profile: profileSummary(state.profile) }),
    });
    const data = await response.json().catch(() => null);
    if (response.ok && data?.ok) {
      const normalized = normalizeSuggestions(data);
      if (normalized) {
        const items = normalized.items.some((item) => !item.url)
          ? await resolveSuggestionLinks(normalized.items)
          : normalized.items;
        state.profile.recommendations = {
          version: 2,
          at: Date.now(),
          source: 'ai',
          summary: normalized.summary,
          items,
        };
        state.discoverStatus = 'done';
        state.discoverError = '';
        saveProfile();
        renderDiscoverView();
        return;
      }
    }
    await applyLocalSuggestions(
      coachErrorMessage(data?.code || `provider-${response.status}`, response.status),
    );
  } catch {
    await applyLocalSuggestions('Não consegui falar com a IA agora.');
  }
}

function openDiscover() {
  if (state.view !== 'discover') state.discoverReturnView = state.view;
  showView('discover');
  state.discoverStatus = 'idle';
  state.discoverError = '';
  renderDiscoverView();
  if (hasProfileData(state.profile) && needsRecommendations()) {
    void requestRecommendations();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeDiscover() {
  const target = state.discoverReturnView === 'session' ? 'session' : 'setup';
  showView(target);
  if (target === 'setup') renderHome();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* POV stories ------------------------------------------------------------ */

function povStory() {
  return getPovStory(state.pov.storyId);
}

function povVersion() {
  return povStory()?.versions?.[state.pov.versionKey] || null;
}

function povQuestion() {
  return povVersion()?.questions?.[state.pov.questionIndex] || null;
}

function povDoneVersions(story) {
  const versions = {};
  for (const meta of POV_VERSION_META) {
    versions[meta.key] = povVersionDone(state.povProgress, story.id, meta.key);
  }
  return versions;
}

function povNextMeta() {
  const keys = povVersionKeys();
  const index = keys.indexOf(state.pov.versionKey);
  return povVersionMeta(keys[(index + 1) % keys.length]);
}

function renderPovView() {
  const host = $('#pov-body');
  if (!host) return;
  const story = povStory();
  if (story && state.pov.mode === 'story') {
    const version = povVersion();
    const questions = version?.questions || [];
    host.innerHTML = renderPovStory({
      story,
      versions: POV_VERSION_META,
      versionKey: state.pov.versionKey,
      showText: state.pov.showText,
      playing: state.pov.playing,
      doneVersions: povDoneVersions(story),
      sentences: splitSentences(version?.text || ''),
      questionsDone: povQuestionsDone(state.povProgress, story.id, state.pov.versionKey),
      totalQuestions: questions.length,
      rewriteTarget: povVersionMeta(povRewriteTarget(state.pov.versionKey)),
      rewriteBest: povRewriteBest(
        state.povProgress,
        story.id,
        state.pov.versionKey,
        povRewriteTarget(state.pov.versionKey),
      ),
    });
    return;
  }
  if (story && state.pov.mode === 'questions') {
    const version = povVersion();
    const questions = version?.questions || [];
    host.innerHTML = renderPovQuestion({
      story,
      meta: povVersionMeta(state.pov.versionKey),
      question: questions[state.pov.questionIndex],
      index: state.pov.questionIndex,
      total: questions.length,
      phase: state.pov.phase,
      pauseLeft: state.pov.pauseLeft,
      showAnswer: state.pov.phase === 'answer',
    });
    return;
  }
  if (story && state.pov.mode === 'rewrite') {
    const source = povVersion();
    const target = story.versions[state.pov.rewriteTarget];
    host.innerHTML = renderPovRewrite({
      story,
      sourceMeta: povVersionMeta(state.pov.versionKey),
      targetMeta: povVersionMeta(state.pov.rewriteTarget),
      sourceText: source?.text || '',
      targetText: target?.text || '',
      answer: state.pov.rewriteAnswer,
      result: state.pov.rewriteResult,
      showModel: state.pov.rewriteShowModel,
      playing: state.pov.playing,
      best: povRewriteBest(
        state.povProgress,
        story.id,
        state.pov.versionKey,
        state.pov.rewriteTarget,
      ),
    });
    return;
  }
  if (story && state.pov.mode === 'done') {
    host.innerHTML = renderPovDone({
      story,
      meta: povVersionMeta(state.pov.versionKey),
      targetMeta: povVersionMeta(state.pov.rewriteTarget),
      nextMeta: povNextMeta(),
      done: povStoryDone(story, state.povProgress),
      total: povVersionKeys().length,
      best: povRewriteBest(
        state.povProgress,
        story.id,
        state.pov.versionKey,
        state.pov.rewriteTarget,
      ),
    });
    return;
  }
  const doneById = {};
  for (const item of POV_STORIES) {
    doneById[item.id] = povStoryDone(item, state.povProgress);
  }
  host.innerHTML = renderPovLibrary({
    stories: POV_STORIES,
    doneById,
    totalVersions: povVersionKeys().length,
    summary: povSummary(POV_STORIES, state.povProgress),
  });
}

function stopPovAudio() {
  const pov = state.pov;
  if (!pov) return;
  pov.token += 1;
  pov.playing = false;
  pov.phase = 'idle';
  window.clearTimeout(pov.timer);
  window.clearInterval(pov.countTimer);
  pov.timer = null;
  pov.countTimer = null;
  stopSpeech();
}

function stopPovPrefetch() {
  state.pov.prefetchToken += 1;
}

function prefetchPovText(text, { rate = 0.86 } = {}) {
  const token = ++state.pov.prefetchToken;
  const lines = splitSentences(text).flatMap((sentence) => splitForSpeech(sentence, 400));
  if (!lines.length) return;
  void (async () => {
    for (const line of lines) {
      if (state.pov.prefetchToken !== token || state.view !== 'pov') return;
      await prefetchSpeech(line, { rate });
    }
  })();
}

function resetPovRewrite() {
  state.pov.rewriteAnswer = '';
  state.pov.rewriteResult = null;
  state.pov.rewriteShowModel = false;
  state.pov.rewriteTarget = povRewriteTarget(state.pov.versionKey);
}

function openPov() {
  stopPovAudio();
  stopPovPrefetch();
  showView('pov');
  state.pov.mode = 'library';
  renderPovView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closePov() {
  stopPovAudio();
  stopPovPrefetch();
  showView('setup');
  renderHome();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openPovStory(storyId) {
  const story = getPovStory(storyId);
  if (!story) return;
  stopPovAudio();
  stopPovPrefetch();
  state.pov.storyId = story.id;
  state.pov.versionKey = 'present';
  state.pov.questionIndex = 0;
  state.pov.mode = 'story';
  state.pov.phase = 'idle';
  resetPovRewrite();
  renderPovView();
  // Keep Kokoro warm: the first sentence is ready before the user asks.
  prefetchPovText(story.versions.present.text);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function povSetVersion(versionKey) {
  if (!povVersionKeys().includes(versionKey)) return;
  stopPovAudio();
  stopPovPrefetch();
  state.pov.versionKey = versionKey;
  state.pov.questionIndex = 0;
  state.pov.mode = 'story';
  state.pov.phase = 'idle';
  resetPovRewrite();
  renderPovView();
  const version = povStory()?.versions?.[versionKey];
  if (version) prefetchPovText(version.text);
}

async function playPovText(text, { rate = 0.86, onDone = null } = {}) {
  if (!text) return;
  stopPovAudio();
  const token = state.pov.token;
  const lines = splitSentences(text).flatMap((sentence) => splitForSpeech(sentence, 400));
  if (!lines.length) return;
  state.pov.playing = true;
  renderPovView();
  let index = 0;
  const step = async () => {
    if (state.pov.token !== token) return;
    if (index >= lines.length) {
      state.pov.playing = false;
      renderPovView();
      if (onDone) onDone();
      return;
    }
    const line = lines[index];
    index += 1;
    // Warm the next sentence while this one plays, so the story flows.
    if (lines[index]) prefetchSpeech(lines[index], { rate });
    let finished = false;
    const finish = () => {
      if (finished || state.pov.token !== token) return;
      finished = true;
      state.pov.timer = window.setTimeout(step, 380);
    };
    const ok = await speak(line, { rate, onEnd: finish });
    if (state.pov.token !== token) return;
    if (!ok) finish();
  };
  void step();
}

function playPovVersion() {
  const version = povVersion();
  if (!version) return;
  if (state.pov.mode !== 'story') {
    state.pov.mode = 'story';
    renderPovView();
  }
  void playPovText(version.text);
}

function playPovSentence(text) {
  const value = String(text || '').trim();
  if (!value) return;
  stopPovAudio();
  const token = state.pov.token;
  state.pov.playing = true;
  renderPovView();
  let finished = false;
  const finish = () => {
    if (finished || state.pov.token !== token) return;
    finished = true;
    state.pov.playing = false;
    renderPovView();
  };
  void (async () => {
    const ok = await speak(value, { rate: 0.86, onEnd: finish });
    if (state.pov.token !== token) return;
    if (!ok) finish();
  })();
}

function startPovQuestions() {
  if (!povVersion()) return;
  stopPovAudio();
  state.pov.mode = 'questions';
  state.pov.questionIndex = 0;
  state.pov.phase = 'idle';
  renderPovView();
  void askPovQuestion();
}

async function askPovQuestion() {
  const question = povQuestion();
  if (!question) return;
  stopPovAudio();
  const token = state.pov.token;
  state.pov.phase = 'asking';
  renderPovView();
  let finished = false;
  const afterQuestion = () => {
    if (finished || state.pov.token !== token) return;
    finished = true;
    if (state.pov.phase !== 'asking') return;
    startPovPause();
  };
  const ok = await speak(question.q, { rate: 0.85, onEnd: afterQuestion });
  if (state.pov.token !== token) return;
  if (!ok) afterQuestion();
}

function startPovPause() {
  if (state.pov.phase !== 'asking') return;
  state.pov.phase = 'pause';
  state.pov.pauseLeft = Math.max(2, Number(state.pov.pauseSec) || 5);
  renderPovView();
  const question = povQuestion();
  if (question) prefetchSpeech(question.a, { rate: 0.9 });
  const token = state.pov.token;
  state.pov.countTimer = window.setInterval(() => {
    if (state.pov.token !== token) {
      window.clearInterval(state.pov.countTimer);
      state.pov.countTimer = null;
      return;
    }
    state.pov.pauseLeft -= 1;
    const count = $('#pov-count');
    if (count) count.textContent = String(Math.max(0, state.pov.pauseLeft));
    if (state.pov.pauseLeft <= 0) revealPovAnswer();
  }, 1000);
}

function revealPovAnswer() {
  if (state.pov.mode !== 'questions' || state.pov.phase === 'answer') return;
  window.clearInterval(state.pov.countTimer);
  state.pov.countTimer = null;
  stopSpeech();
  state.pov.phase = 'answer';
  renderPovView();
  const question = povQuestion();
  if (question) void speak(question.a, { rate: 0.9 });
}

function nextPovQuestion() {
  const version = povVersion();
  if (!version) return;
  if (state.pov.questionIndex + 1 >= version.questions.length) {
    finishPovQuestions();
    return;
  }
  state.pov.questionIndex += 1;
  void askPovQuestion();
}

function finishPovQuestions() {
  const story = povStory();
  const version = povVersion();
  if (!story || !version) return;
  stopPovAudio();
  state.povProgress = recordPovQuestions(state.povProgress, story.id, state.pov.versionKey, {
    questions: version.questions.length,
  });
  store.savePov(state.povProgress);
  state.pov.mode = 'story';
  renderPovView();
  toast('Mini-story concluída. Agora reescreva a versão para concluir o treino.', '');
}

function openPovRewrite() {
  const story = povStory();
  if (!story) return;
  stopPovAudio();
  stopPovPrefetch();
  const targetKey = povRewriteTarget(state.pov.versionKey);
  state.pov.mode = 'rewrite';
  state.pov.rewriteTarget = targetKey;
  state.pov.rewriteAnswer = '';
  state.pov.rewriteResult = null;
  state.pov.rewriteShowModel = false;
  renderPovView();
  const target = story.versions[targetKey];
  if (target) prefetchPovText(target.text);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function checkPovRewrite() {
  const target = povStory()?.versions?.[state.pov.rewriteTarget];
  if (!target) return;
  const answer = String(state.pov.rewriteAnswer || '').trim();
  if (!answer) {
    toast('Escreva sua reescrita antes de corrigir.', 'warn');
    return;
  }
  const result = scoreAttempt(target.text.split(/\s+/), answer);
  result.refText = target.text;
  result.answerText = answer;
  state.pov.rewriteResult = result;
  state.pov.rewriteShowModel = true;
  renderPovView();
  $('.pov-rewrite-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function retryPovRewrite() {
  state.pov.rewriteAnswer = '';
  state.pov.rewriteResult = null;
  state.pov.rewriteShowModel = false;
  renderPovView();
  $('#pov-rewrite-input')?.focus();
}

function togglePovModel() {
  state.pov.rewriteShowModel = !state.pov.rewriteShowModel;
  renderPovView();
}

function finishPovRewrite() {
  const story = povStory();
  const result = state.pov.rewriteResult;
  if (!story || !result) return;
  stopPovAudio();
  stopPovPrefetch();
  state.povProgress = markPovRewrite(state.povProgress, story.id, state.pov.versionKey, {
    targetKey: state.pov.rewriteTarget,
    accuracy: result.accuracy,
  });
  store.savePov(state.povProgress);
  state.pov.mode = 'done';
  renderPovView();
  renderHome();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function playPovRewriteSource() {
  const version = povVersion();
  if (version) void playPovText(version.text);
}

function playPovRewriteModel() {
  const target = povStory()?.versions?.[state.pov.rewriteTarget];
  if (target) void playPovText(target.text);
}

function povNextVersion() {
  const keys = povVersionKeys();
  const index = keys.indexOf(state.pov.versionKey);
  stopPovAudio();
  stopPovPrefetch();
  state.pov.versionKey = keys[(index + 1) % keys.length];
  state.pov.mode = 'story';
  state.pov.questionIndex = 0;
  state.pov.phase = 'idle';
  resetPovRewrite();
  renderPovView();
  const version = povStory()?.versions?.[state.pov.versionKey];
  if (version) prefetchPovText(version.text);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function povBackToStory() {
  stopPovAudio();
  stopPovPrefetch();
  state.pov.mode = 'story';
  state.pov.questionIndex = 0;
  state.pov.phase = 'idle';
  renderPovView();
  const version = povVersion();
  if (version) prefetchPovText(version.text);
}

async function clearDiscoverProfile() {
  const ok = await openConfirmDialog({
    title: 'Limpar o perfil?',
    message:
      'As palavras erradas, os focos de erro e as sugestões do Descobrir serão apagados.',
    detail: 'Baralhos, histórico e progresso continuam intactos.',
    tag: 'perfil',
    tone: 'danger',
    confirmLabel: 'Limpar perfil',
  });
  if (!ok) return;
  state.profile = emptyProfile();
  saveProfile();
  state.discoverStatus = 'idle';
  state.discoverError = '';
  renderDiscoverView();
  toast('Perfil de dificuldades limpo.');
}

function placeWordMenu(tool) {
  const menu = tool?.querySelector?.('.word-menu');
  if (!menu) return;
  const toolRect = tool.getBoundingClientRect();
  const width = menu.offsetWidth;
  if (!width) return;
  const margin = 8;
  const center = toolRect.left + toolRect.width / 2;
  let shift = 0;
  if (center - width / 2 < margin) shift = margin - (center - width / 2);
  const right = center + width / 2 + shift;
  if (right > window.innerWidth - margin) {
    shift -= right - (window.innerWidth - margin);
  }
  menu.style.setProperty('--word-menu-shift', `${Math.round(shift)}px`);
}

function handleWordMenuPointer(event) {
  const tool = event.target.closest?.('.word-tool');
  if (!tool || tool.contains(event.relatedTarget)) return;
  placeWordMenu(tool);
}

function handleWordMenuFocus(event) {
  const tool = event.target.closest?.('.word-tool');
  if (tool) placeWordMenu(tool);
}

function handleDelegatedClick(event) {
  const modeCard = event.target.closest?.('.home-hub .mode-card');
  const modeInput = modeCard?.querySelector('input[name="mode"]');
  if (modeCard && modeInput) {
    modeInput.checked = true;
    state.settings.mode = normalizeMode(modeInput.value);
    persistSettings();
    syncSetupModeUi();
    openLoadView(state.settings.mode);
    return;
  }
  const ankiWord = event.target.closest?.('[data-anki-word]');
  if (ankiWord) {
    event.preventDefault();
    const selection = window.getSelection();
    if (
      selection &&
      !selection.isCollapsed &&
      selection.toString().trim().length > 0
    ) {
      return;
    }
    if (state.settings.mode === 'shadowing' || state.shadow.live.active) {
      toast('No shadowing as palavras não vão para o Anki.', '');
      return;
    }
    const touchWord =
      ankiWord.classList.contains('word-hit') &&
      window.matchMedia?.('(hover: none)').matches;
    if (touchWord) {
      ankiWord.focus({ preventScroll: true });
      return;
    }
    const wordHit =
      ankiWord.closest('.word-tool')?.querySelector('.word-hit') ||
      (ankiWord.classList.contains('word-hit') ? ankiWord : null);
    openSaveWordDialog(
      ankiWord.dataset.ankiWord,
      currentReferenceContext(),
      wordHit,
    );
    return;
  }
  const speakTarget = event.target.closest?.('[data-speak]');
  if (speakTarget && !speakTarget.closest('[data-action]')) {
    event.preventDefault();
    speak(speakTarget.dataset.speak || speakTarget.textContent, {
      lang: state.shadow.live.lang || 'en-US',
      rate: 0.82,
    });
    return;
  }
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const action = trigger.dataset.action;
  if (action === 'confirm-ok') {
    event.preventDefault();
    submitConfirmDialog();
    return;
  }
  if (action === 'confirm-cancel') {
    event.preventDefault();
    settleConfirmDialog(confirmPending?.withInput ? null : false);
    return;
  }
  if (action === 'save-word-close') {
    event.preventDefault();
    closeSaveWordDialog();
    return;
  }
  if (action === 'save-word-deck') {
    event.preventDefault();
    if (state.saveWord) {
      state.saveWord.deckId = trigger.dataset.deck || state.saveWord.deckId;
      const input = $('#save-word-new-deck');
      if (input) input.value = '';
      renderSaveWordDecks();
    }
    return;
  }
  if (action === 'save-word-confirm') {
    event.preventDefault();
    confirmSaveWord();
    return;
  }
  if (action === 'help') {
    openHelp();
    return;
  }
  if (action === 'open-recent') {
    event.preventDefault();
    const videoId = trigger.dataset.videoId;
    if (!videoId) return;
    openLoadView(state.settings.mode);
    $('#video-url').value = videoId;
    state.settings = readFormSettings();
    fetchAndPrepare({ input: videoId, startMs: null }).then((result) => {
      if (result) renderReady(result.data, result.startInfo);
    });
    return;
  }
  if (action === 'start-session') {
    event.preventDefault();
    startSessionFromSetup();
    return;
  }
  if (action === 'smart-start') {
    event.preventDefault();
    startSessionFromSetup({ smart: true });
    return;
  }
  if (action === 'back-home') {
    event.preventDefault();
    goHome();
    return;
  }
  if (action === 'back-setup') {
    event.preventDefault();
    backToSetup();
    return;
  }
  if (action === 'start') {
    event.preventDefault();
    unlockAudio();
    const startMs = state.startInfo?.startMs ?? 0;
    if (state.settings.mode === 'shadowing') {
      const live = state.shadow.live;
      live.micManualOff = false;
      live.permissionWarned = false;
      void (async () => {
        await probeSpeechSupport();
        if (!live.supported) {
          if (!live.permissionWarned) {
            live.permissionWarned = true;
            toast(micPermissionMessage(), 'warn');
          }
          return;
        }
        const granted = await ensureLiveMicPermission({ prompt: true });
        if (!granted) {
          if (!live.permissionWarned) {
            live.permissionWarned = true;
            toast(micPermissionMessage(), 'warn');
          }
          return;
        }
        beginSegment(startMs);
      })();
      return;
    }
    beginSegment(startMs);
    return;
  }
  if (action === 'resume-session') {
    event.preventDefault();
    resumeStoredSession();
    return;
  }
  if (action === 'discard-session') {
    event.preventDefault();
    discardStoredSession();
    return;
  }
  if (action === 'pause-now') {
    event.preventDefault();
    cutNow({ manual: true });
    return;
  }
  if (action === 'check') {
    event.preventDefault();
    submitAnswer();
    return;
  }
  if (action === 'roleplay-pause') {
    event.preventDefault();
    enterRoleplayAsk();
    return;
  }
  if (action === 'roleplay-resume' || action === 'roleplay-continue') {
    event.preventDefault();
    resumeRoleplay();
    return;
  }
  if (action === 'roleplay-retry') {
    event.preventDefault();
    retryRoleplay();
    return;
  }
  if (action === 'roleplay-replay') {
    event.preventDefault();
    replayRoleplayPrompt();
    return;
  }
  if (action === 'roleplay-mode-voice') {
    event.preventDefault();
    state.answerMode = 'voice';
    if (state.roleplay) state.roleplay.answerMode = 'voice';
    renderPanel();
    startRoleplayListening();
    return;
  }
  if (action === 'roleplay-mode-type') {
    event.preventDefault();
    stopRoleplayListening();
    state.answerMode = 'type';
    if (state.roleplay) state.roleplay.answerMode = 'type';
    renderPanel();
    focusRoleplayAnswer();
    return;
  }
  if (action === 'roleplay-mic') {
    event.preventDefault();
    startRoleplayListening();
    return;
  }
  if (action === 'roleplay-submit') {
    event.preventDefault();
    submitRoleplay();
    return;
  }
  if (action === 'replay') {
    event.preventDefault();
    replaySegment();
    return;
  }
  if (action === 'replay-slow') {
    event.preventDefault();
    replaySegment({ slow: true });
    return;
  }
  if (action === 'retry') {
    event.preventDefault();
    retrySegment();
    return;
  }
  if (action === 'resume-segment') {
    event.preventDefault();
    resumeSegment();
    return;
  }
  if (action === 'finish-exercise') {
    event.preventDefault();
    finishExercise();
    return;
  }
  if (action === 'finish-add-deck') {
    event.preventDefault();
    ensureAnki();
    const name = $('#finish-deck-name')?.value?.trim() || '';
    let deck = null;
    if (name) {
      deck = createDeck(name);
      state.anki.decks.push(deck);
    } else {
      const selected = $('#finish-deck')?.value;
      deck = ankiDecks().find((item) => item.id === selected) || ankiDeck();
    }
    if (!deck) return;
    const result = addWords(state.anki, deck.id, state.pendingWords);
    state.anki = result.anki;
    state.anki.lastDeckId = deck.id;
    state.ankiDeckId = deck.id;
    state.finishDeckDone = true;
    state.finishDeckName = deck.name;
    state.pendingWords = [];
    state.pendingWordKeys = new Set();
    saveAnkiState();
    renderPanel();
    toast(
      `${result.added} palavra${result.added === 1 ? '' : 's'} adicionada${
        result.added === 1 ? '' : 's'
      } em “${deck.name}”.`,
      '',
    );
    return;
  }
  if (action === 'finish-skip-deck') {
    event.preventDefault();
    state.finishDeckDone = true;
    state.finishDeckName = '';
    state.pendingWords = [];
    state.pendingWordKeys = new Set();
    renderPanel();
    return;
  }
  if (action === 'finish-open-anki') {
    event.preventDefault();
    openAnki('review');
    return;
  }
  if (action === 'save-clip') {
    event.preventDefault();
    saveCurrentClip();
    return;
  }
  if (action === 'clip-open') {
    event.preventDefault();
    void openSavedClip(trigger.dataset.clip);
    return;
  }
  if (action === 'clip-remove') {
    event.preventDefault();
    void removeSavedClip(trigger.dataset.clip);
    return;
  }
  if (action === 'play-selection') {
    event.preventDefault();
    playSelection();
    return;
  }
  if (action === 'voice-toggle') {
    event.preventDefault();
    toggleVoiceTry();
    return;
  }
  if (action === 'voice-mode') {
    event.preventDefault();
    setVoiceMode(trigger.dataset.video === '1');
    return;
  }
  if (action === 'voice-start') {
    event.preventDefault();
    void startVoiceTry();
    return;
  }
  if (action === 'voice-stop') {
    event.preventDefault();
    stopVoiceTry();
    return;
  }
  if (action === 'save-video') {
    event.preventDefault();
    saveCurrentVideo();
    return;
  }
  if (action === 'retry-video') {
    event.preventDefault();
    void retryCurrentVideo();
    return;
  }
  if (action === 'saved-start') {
    event.preventDefault();
    void startSavedVideo(trigger.dataset.video);
    return;
  }
  if (action === 'saved-remove') {
    event.preventDefault();
    void removeSavedVideo(trigger.dataset.video);
    return;
  }
  if (action === 'finish-filter') {
    event.preventDefault();
    state.finishFilter = trigger.dataset.filter === 'all' ? 'all' : 'review';
    state.finishLimit = 12;
    renderPanel();
    return;
  }
  if (action === 'finish-more') {
    event.preventDefault();
    state.finishLimit = (Number(state.finishLimit) || 12) + 12;
    renderPanel();
    return;
  }
  if (action === 'line-review-open') {
    event.preventDefault();
    openLineReview(trigger.dataset.start);
    return;
  }
  if (action === 'line-review-close') {
    event.preventDefault();
    closeLineReview();
    return;
  }
  if (action === 'line-review-play') {
    event.preventDefault();
    playLineReview();
    return;
  }
  if (action === 'line-review-slow') {
    event.preventDefault();
    playLineReview({ slow: true });
    return;
  }
  if (action === 'line-review-practice') {
    event.preventDefault();
    void practiceLineReview();
    return;
  }
  if (action === 'line-review-redo') {
    event.preventDefault();
    redoLineReview();
    return;
  }
  if (action === 'next') {
    event.preventDefault();
    nextSegment();
    return;
  }
  if (action === 'finish') {
    event.preventDefault();
    finishSession();
    return;
  }
  if (action === 'skip') {
    event.preventDefault();
    skipSegment();
    return;
  }
  if (action === 'toggle-play') {
    event.preventDefault();
    togglePlay();
    return;
  }
  if (action === 'mute') {
    return;
  }
  if (action === 'settings') {
    event.preventDefault();
    openSettings();
    return;
  }
  if (action === 'history') {
    event.preventDefault();
    renderHistorySection();
    const dialog = $('#history-dialog');
    if (dialog && !dialog.open) dialog.showModal();
    return;
  }
  if (action === 'notebook') {
    event.preventDefault();
    openNotebook();
    return;
  }
  if (action === 'anki') {
    event.preventDefault();
    openAnki(state.view === 'setup' ? 'review' : state.ankiTab);
    return;
  }
  if (action === 'discover') {
    event.preventDefault();
    openDiscover();
    return;
  }
  if (action === 'discover-refresh') {
    event.preventDefault();
    void requestRecommendations();
    return;
  }
  if (action === 'discover-clear') {
    event.preventDefault();
    void clearDiscoverProfile();
    return;
  }
  if (action === 'back-from-discover') {
    event.preventDefault();
    closeDiscover();
    return;
  }
  if (action === 'pov') {
    event.preventDefault();
    openPov();
    return;
  }
  if (action === 'back-from-pov') {
    event.preventDefault();
    closePov();
    return;
  }
  if (action === 'pov-open') {
    event.preventDefault();
    openPovStory(trigger.dataset.story);
    return;
  }
  if (action === 'pov-version') {
    event.preventDefault();
    povSetVersion(trigger.dataset.version);
    return;
  }
  if (action === 'pov-play') {
    event.preventDefault();
    playPovVersion();
    return;
  }
  if (action === 'pov-stop') {
    event.preventDefault();
    stopPovAudio();
    renderPovView();
    return;
  }
  if (action === 'pov-say') {
    event.preventDefault();
    playPovSentence(trigger.dataset.text);
    return;
  }
  if (action === 'pov-toggle-text') {
    event.preventDefault();
    state.pov.showText = !state.pov.showText;
    renderPovView();
    return;
  }
  if (action === 'pov-start-questions') {
    event.preventDefault();
    startPovQuestions();
    return;
  }
  if (action === 'pov-start-rewrite') {
    event.preventDefault();
    openPovRewrite();
    return;
  }
  if (action === 'pov-check-rewrite') {
    event.preventDefault();
    checkPovRewrite();
    return;
  }
  if (action === 'pov-toggle-model') {
    event.preventDefault();
    togglePovModel();
    return;
  }
  if (action === 'pov-retry-rewrite') {
    event.preventDefault();
    retryPovRewrite();
    return;
  }
  if (action === 'pov-finish-rewrite') {
    event.preventDefault();
    finishPovRewrite();
    return;
  }
  if (action === 'pov-play-source') {
    event.preventDefault();
    playPovRewriteSource();
    return;
  }
  if (action === 'pov-play-model') {
    event.preventDefault();
    playPovRewriteModel();
    return;
  }
  if (action === 'pov-question-play') {
    event.preventDefault();
    void askPovQuestion();
    return;
  }
  if (action === 'pov-show-answer') {
    event.preventDefault();
    revealPovAnswer();
    return;
  }
  if (action === 'pov-next-question') {
    event.preventDefault();
    nextPovQuestion();
    return;
  }
  if (action === 'pov-back-to-story') {
    event.preventDefault();
    povBackToStory();
    return;
  }
  if (action === 'pov-next-version') {
    event.preventDefault();
    povNextVersion();
    return;
  }
  if (action === 'pov-replay-version') {
    event.preventDefault();
    playPovVersion();
    return;
  }
  if (action === 'pov-back') {
    event.preventDefault();
    stopPovAudio();
    stopPovPrefetch();
    state.pov.mode = 'library';
    state.pov.storyId = null;
    renderPovView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (action === 'back-from-anki') {
    event.preventDefault();
    closeAnki();
    return;
  }
  if (action === 'anki-tab') {
    event.preventDefault();
    state.ankiTab = ['review', 'decks', 'cards', 'stats'].includes(trigger.dataset.tab)
      ? trigger.dataset.tab
      : 'review';
    state.ankiSelected.clear();
    if (state.ankiTab === 'review') state.ankiStarted = false;
    renderAnki();
    return;
  }
  if (action === 'anki-pick-deck') {
    event.preventDefault();
    state.ankiDeckId = trigger.dataset.deck;
    state.anki.lastDeckId = state.ankiDeckId;
    state.ankiSelected.clear();
    if (state.ankiStarted) {
      buildAnkiQueue();
      const picked = ankiCurrentCard();
      if (picked) void ensureAnkiDefinition(picked.id);
    }
    saveAnkiState();
    renderAnki();
    return;
  }
  if (action === 'anki-start') {
    event.preventDefault();
    state.ankiStarted = true;
    buildAnkiQueue();
    const first = ankiCurrentCard();
    if (first) void ensureAnkiDefinition(first.id);
    renderAnki();
    return;
  }
  if (action === 'anki-show') {
    event.preventDefault();
    state.ankiShowAnswer = true;
    const card = ankiCurrentCard();
    if (card) void ensureAnkiDefinition(card.id);
    renderAnki();
    return;
  }
  if (action === 'anki-define') {
    event.preventDefault();
    const cardId = trigger.dataset.card;
    if (cardId) {
      state.ankiDefTried.delete(cardId);
      void ensureAnkiDefinition(cardId);
    }
    return;
  }
  if (action === 'anki-rate') {
    event.preventDefault();
    rateAnki(Number(trigger.dataset.rating) || 0);
    return;
  }
  if (action === 'anki-undo') {
    event.preventDefault();
    undoAnki();
    return;
  }
  if (action === 'anki-suspend') {
    event.preventDefault();
    toggleAnkiSuspend(trigger.dataset.card);
    return;
  }
  if (action === 'anki-reset') {
    event.preventDefault();
    resetAnkiCard(trigger.dataset.card);
    return;
  }
  if (action === 'anki-delete') {
    event.preventDefault();
    void deleteAnkiCard(trigger.dataset.card);
    return;
  }
  if (action === 'anki-edit') {
    event.preventDefault();
    startAnkiEditor(trigger.dataset.card);
    return;
  }
  if (action === 'anki-new-card') {
    event.preventDefault();
    startAnkiEditor('new');
    return;
  }
  if (action === 'anki-clear-search') {
    event.preventDefault();
    state.ankiSearch = '';
    state.ankiSelected.clear();
    const input = $('#anki-search');
    if (input) {
      input.value = '';
      input.focus();
    }
    updateAnkiSearchUi();
    syncAnkiBulkUi();
    return;
  }
  if (action === 'anki-select-all') {
    event.preventDefault();
    toggleAnkiSelectAll();
    return;
  }
  if (action === 'anki-bulk-clear') {
    event.preventDefault();
    state.ankiSelected.clear();
    for (const row of document.querySelectorAll('.anki-browser-row[data-card-id]')) {
      row.classList.remove('is-selected');
      const box = row.querySelector('[data-anki-select]');
      if (box) box.checked = false;
    }
    syncAnkiBulkUi();
    return;
  }
  if (action === 'anki-bulk-suspend' || action === 'anki-bulk-reactivate') {
    event.preventDefault();
    ankiBulkSuspend(action === 'anki-bulk-suspend');
    return;
  }
  if (action === 'anki-bulk-reset') {
    event.preventDefault();
    ankiBulkReset();
    return;
  }
  if (action === 'anki-bulk-delete') {
    event.preventDefault();
    void ankiBulkDelete();
    return;
  }
  if (action === 'anki-save-card') {
    event.preventDefault();
    saveAnkiEditor();
    return;
  }
  if (action === 'anki-cancel-edit') {
    event.preventDefault();
    state.ankiEditId = null;
    renderAnki();
    return;
  }
  if (action === 'anki-create-deck') {
    event.preventDefault();
    createAnkiDeckFromInput();
    return;
  }
  if (action === 'anki-rename-deck') {
    event.preventDefault();
    void renameAnkiDeck(trigger.dataset.deck);
    return;
  }
  if (action === 'anki-delete-deck') {
    event.preventDefault();
    void deleteAnkiDeck(trigger.dataset.deck);
    return;
  }
  if (action === 'anki-study-deck') {
    event.preventDefault();
    state.ankiDeckId = trigger.dataset.deck;
    state.ankiTab = 'review';
    buildAnkiQueue();
    saveAnkiState();
    renderAnki();
    return;
  }
  if (action === 'anki-export') {
    event.preventDefault();
    exportAnki();
    return;
  }
  if (action === 'anki-import') {
    event.preventDefault();
    $('#anki-import')?.click();
    return;
  }
  if (action === 'progress') {
    event.preventDefault();
    openProgress();
    return;
  }
  if (action === 'note-speak') {
    event.preventDefault();
    const entry = state.notebook.find((item) => item.key === trigger.dataset.key);
    if (entry) speak(entry.word, { lang: state.shadow.live.lang || 'en-US', rate: 0.82 });
    return;
  }
  if (action === 'note-knew' || action === 'note-review') {
    event.preventDefault();
    reviewNotebookWord(trigger.dataset.key, action === 'note-knew');
    return;
  }
  if (action === 'note-add') {
    event.preventDefault();
    addNotebookWord();
    return;
  }
  if (action === 'diagnostics' || action === 'diagnostics-refresh') {
    event.preventDefault();
    $('#settings-dialog')?.close();
    const dialog = $('#diagnostics-dialog');
    if (dialog && !dialog.open) dialog.showModal();
    void renderDiagnostics();
    return;
  }
  if (action === 'test-mic') {
    event.preventDefault();
    void testMicrophone();
    return;
  }
  if (action === 'copy-lesson') {
    event.preventDefault();
    const label = trigger.textContent;
    void copyLessonLink().then((ok) => {
      if (!ok) return;
      trigger.textContent = 'Link copiado';
      window.setTimeout(() => {
        trigger.textContent = label;
      }, 1600);
    });
    return;
  }
  if (action === 'focus-mode') {
    event.preventDefault();
    toggleFocusMode();
    return;
  }
  if (action === 'print-report') {
    event.preventDefault();
    printReport();
    return;
  }
  if (action === 'import-session') {
    event.preventDefault();
    $('#import-session')?.click();
    return;
  }
  if (action === 'exit') {
    event.preventDefault();
    void requestExitSession();
    return;
  }
  if (action === 'export') {
    event.preventDefault();
    exportSession();
    return;
  }
  if (action === 'copy-reference') {
    event.preventDefault();
    copyReference();
    return;
  }
  if (action === 'retry-load') {
    event.preventDefault();
    if (state.lastLoad) {
      enterSession({ prime: true });
    } else {
      backToSetup();
    }
    return;
  }
  if (action === 'shadow-play') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    if (state.shadow.live.micOn) stopLiveMicrophone({ manual: true });
    else void startLiveMicrophone();
    return;
  }
  if (action === 'shadow-stop') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    stopLiveMicrophone({ manual: true });
    return;
  }
  if (action === 'live-pause') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    togglePlay();
    updateLiveDom();
    return;
  }
  if (action === 'shadow-score') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    state.shadow.hideScore = !state.shadow.hideScore;
    updateLiveDom();
    return;
  }
  if (action === 'live-device') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    void enableOnDeviceSpeech();
    return;
  }
  if (action === 'live-prev') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    previousLiveLine();
    return;
  }
  if (action === 'live-repeat') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    repeatLiveLine();
    return;
  }
  if (action === 'live-repeat-slow') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    repeatLiveLine({ slow: true });
    return;
  }
  if (action === 'live-normal-speed') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    const live = state.shadow.live;
    live.lineRate = state.settings.speed;
    if (state.playerReady) state.player.setRate(state.settings.speed);
    updateLiveDom();
    toast('Velocidade normal de volta.', '');
    return;
  }
  if (action === 'guided-toggle') {
    event.preventDefault();
    toggleGuided();
    return;
  }
  if (action === 'guided-do') {
    event.preventDefault();
    runGuidedStep();
    return;
  }
  if (action === 'guided-next') {
    event.preventDefault();
    advanceGuidedStep();
    return;
  }
  if (action === 'guided-hide') {
    event.preventDefault();
    hideGuidedResult();
    return;
  }
  if (action === 'speak-line') {
    event.preventDefault();
    const live = state.shadow.live;
    const text =
      trigger.dataset.speakText ||
      (live.active ? currentLiveLine()?.reference.text : state.segment.reference?.text);
    const value = text || '';
    const karaoke =
      !live.active && state.phase === 'reviewing' && Boolean($('#panel-content .js-ref-line'));
    if (karaoke) clearReviewKaraoke();
    speak(value, {
      lang: live.lang || 'en-US',
      rate: trigger.dataset.slow === 'true' ? 0.65 : 0.9,
      onBoundary: karaoke
        ? (charIndex) => highlightReviewToken(value, charIndex)
        : null,
      onEnd: karaoke ? () => clearReviewKaraoke() : null,
    });
    return;
  }
  if (action === 'shadow-blur') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    state.shadow.blurred = !state.shadow.blurred;
    if (state.shadow.live.active) updateLiveDom();
    else renderPanel();
    return;
  }
  if (action === 'shadow-restart') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    restartLiveShadowing();
    return;
  }
  if (action === 'record-start') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    toggleRecording();
    return;
  }
  if (action === 'record-stop') {
    event.preventDefault();
    if (state.shadow.live.guided?.active) return;
    stopRecording();
    return;
  }
}

function handleDelegatedChange(event) {
  const target = event.target;
  if (target?.name === 'mode') {
    state.settings.mode = normalizeMode(target.value);
    persistSettings();
    syncSetupModeUi();
    openLoadView(state.settings.mode);
    return;
  }
  if (state.shadow.live?.guided?.active && (target?.id === 'live-delay' || target?.id === 'live-lang')) {
    return;
  }
  if (target?.id === 'ready-track') {
    handleTrackChange(target.value);
    return;
  }
  if (target?.id === 'voice-delay') {
    const seconds = Number(target.value);
    state.voiceTry.delayMs = clamp(
      Math.round((Number.isFinite(seconds) ? seconds : 0.8) * 1000),
      0,
      2500,
    );
    return;
  }
  if (target?.id === 'live-delay') {
    const live = state.shadow.live;
    if (!live.active) return;
    const seconds = Number(target.value);
    live.delayMs = clamp(Math.round((Number.isFinite(seconds) ? seconds : 0.9) * 1000), 0, 4000);
    live.lastAlignAt = 0;
    const effective = liveEffectiveMs();
    const index = lineIndexAt(live.lines, effective);
    if (index >= 0 && index !== live.lineIndex) {
      finalizeLiveLine();
      applyLiveLine(index);
    } else {
      updateLiveAlignment();
      updateLiveProgress(effective);
    }
    return;
  }
  if (target?.id === 'live-lang') {
    const live = state.shadow.live;
    if (!live.active) return;
    live.lang = target.value || 'en-US';
    live.error = '';
    if (live.micOn) {
      stopLiveMicrophone({ silent: true });
      live.finalText = '';
      live.interimText = '';
      live.recognized = '';
      live.result = null;
      live.expectedCount = 0;
      live.micOn = true;
      startLiveRecognizer();
      updateLiveDom();
    }
    return;
  }
  if (target?.id === 'speed-select') {
    const speed = Number(target.value);
    state.settings.speed = SPEEDS.includes(speed) ? speed : 1;
    persistSettings();
    if (state.playerReady) state.player.setRate(state.settings.speed);
    const live = state.shadow.live;
    if (live.active && live.holdLineIndex === null) live.lineRate = state.settings.speed;
    syncSpeedUi();
    updateLiveDom();
    return;
  }
  if (target?.id === 'settings-interval') {
    syncIntervalUi(target.value);
    persistSettings();
    applySettingsToForm();
    if (state.shadow.live.active) {
      toast('O novo intervalo vale ao recomeçar o shadowing.', '');
    }
    return;
  }
  if (target?.name === 'settings-mode') {
    const nextMode = normalizeMode(target.value);
    const inSession =
      state.view === 'session' &&
      Boolean(state.transcript) &&
      !['idle', 'done'].includes(state.phase);
    if (inSession && (nextMode === 'roleplay' || state.settings.mode === 'roleplay')) {
      const current = $(
        `input[name="settings-mode"][value="${state.settings.mode}"]`,
      );
      if (current) current.checked = true;
      toast('Roleplay começa na home. Saia da sessão e escolha Roleplay.', 'warn');
      return;
    }
    state.settings.mode = nextMode;
    setText('#mode-label', modeLabel());
    persistSettings();
    applySettingsToForm();
    if (state.shadow.live.active && state.settings.mode !== 'shadowing') {
      stopLiveShadowing();
      toast('Saia e comece de novo para usar o novo modo.', 'warn');
    } else if (state.phase === 'answering' || state.phase === 'reviewing') {
      toast('O modo novo vale a partir do próximo trecho.');
    }
    return;
  }
  if (target?.id === 'settings-snap') {
    state.settings.snap = target.checked;
    persistSettings();
    applySettingsToForm();
    return;
  }
  if (target?.id === 'settings-sound') {
    state.settings.sound = target.checked;
    persistSettings();
    applySettingsToForm();
  }
}

function openHelp() {
  const dialog = $('#help-dialog');
  if (dialog && !dialog.open) dialog.showModal();
}
// ---------------------------------------------------------------------- init

function applyLessonParams(params) {
  const mode = params.get('mode');
  if (mode) {
    state.settings.mode = normalizeMode(mode);
    const input = $(`input[name="mode"][value="${state.settings.mode}"]`);
    if (input) input.checked = true;
    syncSetupModeUi();
  }
  const interval = Number(params.get('interval'));
  if (Number.isFinite(interval) && interval >= 4 && interval <= 60) {
    syncIntervalUi(interval);
  }
  const speed = Number(params.get('speed'));
  if (SPEEDS.includes(speed)) {
    state.settings.speed = speed;
    syncSpeedUi();
  }
  const startParam = params.get('start');
  const start = startParam === null ? NaN : Number(startParam);
  if (Number.isFinite(start) && start >= 0) {
    const minutes = Math.floor(start / 60);
    const seconds = Math.floor(start % 60);
    const field = $('#start-time');
    if (field) field.value = `${minutes}:${String(seconds).padStart(2, '0')}`;
  }
}

function init() {
  initCustomSelects();
  void loadAiStatus();
  state.povProgress = normalizePovProgress(state.povProgress);
  state.anki = migrateNotebook(state.anki || emptyAnki(), state.notebook);
  store.saveAnki(state.anki);
  if (state.notebook.length) {
    store.saveNotebook([]);
    state.notebook = [];
  }
  if (!state.ankiDeckId) {
    state.ankiDeckId = state.anki.lastDeckId || state.anki.decks[0]?.id || null;
  }
  if (state.settings.volume > 0) state.lastVolume = state.settings.volume;
  applySettingsToForm();
  renderRecentBlock();
  renderResumeBlock();
  refreshAnkiBadge();
  renderHome();
  syncSetupModeUi();
  syncFocusUi();
  bindEvents();
  const params = new URLSearchParams(window.location.search);
  const videoParam = params.get('v') || params.get('url');
  if (videoParam) {
    const field = $('#video-url');
    if (field) field.value = videoParam;
    if (params.get('lesson') !== '1') {
      ensureLoadMode();
      const form = $('#setup-form');
      if (form) form.hidden = false;
    }
  }
  if (videoParam && params.get('lesson') === '1') {
    applyLessonParams(params);
    state.settings = readFormSettings();
    persistSettings();
    const startParam = params.get('start');
    const startMs = startParam === null ? null : Number(startParam);
    void fetchAndPrepare({
      input: videoParam,
      startMs: startMs !== null && Number.isFinite(startMs) ? Math.round(startMs * 1000) : null,
    }).then((result) => {
      if (result) renderReady(result.data, result.startInfo);
    });
  }
  updatePlayIcon();
  window.__echo = {
    getState: () => ({
      view: state.view,
      phase: state.phase,
      replayActive: state.replayActive,
      mode: state.settings.mode,
      intervalSec: state.settings.intervalSec,
      speed: state.settings.speed,
      volume: state.settings.volume,
      videoId: state.transcript?.videoId || null,
      title: state.transcript?.title || null,
      segmentIndex: state.segment.index,
      startMs: state.segment.startMs,
      cutTargetMs: state.segment.cutTargetMs,
      cutMs: state.segment.cutMs,
      referenceText: state.segment.reference?.text || '',
      referenceWords: state.segment.reference?.words?.length || 0,
      answer: state.answer,
      cloze: state.segment.cloze
        ? {
            hiddenCount: state.segment.cloze.hiddenCount,
            hidden: state.segment.cloze.items.filter((item) => item.hidden).map((item) => item.display),
          }
        : null,
      result: state.result
        ? {
            accuracy: state.result.accuracy,
            correct: state.result.correct,
            total: state.result.total,
            missing: state.result.missing,
            substitutions: state.result.substitutions,
            extras: state.result.extras,
          }
        : null,
      historyLength: state.history.length,
      live: state.shadow.live.active
        ? {
            active: true,
            micOn: state.shadow.live.micOn,
            listening: state.shadow.live.listening,
            paused: state.shadow.live.paused,
            processing: state.shadow.live.processing,
            lineRate: state.shadow.live.lineRate,
            guided: state.shadow.live.guided,
            lineIndex: state.shadow.live.lineIndex,
            lineCount: state.shadow.live.lines.length,
            delayMs: state.shadow.live.delayMs,
            lang: state.shadow.live.lang,
            recognized: state.shadow.live.recognized,
            expected: state.shadow.live.expectedCount,
            accuracy: state.shadow.live.result?.accuracy ?? null,
          }
        : null,
      playerTime: state.player?.time?.() || 0,
      playerState: state.player?.state?.() ?? null,
      duration: state.player?.duration?.() || (state.transcript?.durationMs || 0) / 1000,
      startInfo: state.startInfo,
      track: state.transcript?.selectedTrack || null,
      timing: state.transcript?.timing || null,
      alignment: state.transcript?.alignment || null,
      pov: {
        mode: state.pov.mode,
        storyId: state.pov.storyId,
        versionKey: state.pov.versionKey,
        questionIndex: state.pov.questionIndex,
        phase: state.pov.phase,
        playing: state.pov.playing,
        showText: state.pov.showText,
        rewriteTarget: state.pov.rewriteTarget,
        rewriteAnswer: state.pov.rewriteAnswer,
        rewriteShowModel: state.pov.rewriteShowModel,
        rewriteResult: state.pov.rewriteResult
          ? {
              accuracy: state.pov.rewriteResult.accuracy,
              correct: state.pov.rewriteResult.correct,
              total: state.pov.rewriteResult.total,
              perfect: state.pov.rewriteResult.perfect,
            }
          : null,
        done: povSummary(POV_STORIES, state.povProgress),
      },
    }),
    getTranscript: () => state.transcript,
    getReference: () => state.segment.reference,
    player: () => state.player,
    startNow: () => {
      if (state.phase === 'paused') {
        resumeSegment();
        return true;
      }
      if (state.phase === 'shadowing' && state.shadow.live?.paused) {
        togglePlay();
        return true;
      }
      if (state.phase === 'idle') {
        beginSegment(state.startInfo?.startMs || 0);
        return true;
      }
      return false;
    },
  };
}

init();
