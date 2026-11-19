// Local persistence. Sessions hold only answers, timings and scores; the
// caption text lives on the server cache and is re-fetched when needed.

const SESSION_KEY = 'echo.session.v1';
const RECENT_KEY = 'echo.recent.v1';
const SETTINGS_KEY = 'echo.settings.v1';
const NOTEBOOK_KEY = 'echo.notebook.v1';
const STATS_KEY = 'echo.stats.v1';
const ANKI_KEY = 'echo.anki.v1';
const PROFILE_KEY = 'echo.profile.v1';
const SAVED_KEY = 'echo.saved.v1';
const CLIPS_KEY = 'echo.clips.v1';
const POV_KEY = 'echo.pov.v1';
const MAX_RECENT = 8;

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadStoredSession() {
  const value = read(SESSION_KEY, null);
  if (!value || typeof value !== 'object' || !value.videoId) return null;
  return value;
}

export function saveStoredSession(session) {
  return write(SESSION_KEY, {
    ...session,
    updatedAt: new Date().toISOString(),
  });
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore.
  }
}

export function loadRecent() {
  const value = read(RECENT_KEY, []);
  return Array.isArray(value) ? value.slice(0, MAX_RECENT) : [];
}

export function addRecent(entry) {
  if (!entry?.videoId) return;
  const list = loadRecent().filter((item) => item.videoId !== entry.videoId);
  list.unshift({
    ...entry,
    updatedAt: new Date().toISOString(),
  });
  write(RECENT_KEY, list.slice(0, MAX_RECENT));
}

export function loadSettings() {
  const value = read(SETTINGS_KEY, null);
  return value && typeof value === 'object' ? value : null;
}

export function saveSettings(settings) {
  return write(SETTINGS_KEY, settings);
}

export function loadNotebook() {
  const value = read(NOTEBOOK_KEY, []);
  return Array.isArray(value) ? value : [];
}

export function saveNotebook(entries) {
  return write(NOTEBOOK_KEY, Array.isArray(entries) ? entries.slice(-400) : []);
}

export function loadStats() {
  const value = read(STATS_KEY, null);
  return value && typeof value === 'object' && value.days ? value : null;
}

export function saveStats(stats) {
  return write(STATS_KEY, stats);
}

export function loadAnki() {
  const value = read(ANKI_KEY, null);
  return value && typeof value === 'object' && Array.isArray(value.decks) ? value : null;
}

export function saveAnki(anki) {
  return write(ANKI_KEY, anki);
}

export function loadProfile() {
  const value = read(PROFILE_KEY, null);
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

export function saveProfile(profile) {
  return write(PROFILE_KEY, profile);
}

export function loadSavedVideos() {
  const value = read(SAVED_KEY, null);
  if (!value || typeof value !== 'object' || !Array.isArray(value.items)) {
    return { version: 1, items: [] };
  }
  return value;
}

export function saveSavedVideos(value) {
  return write(SAVED_KEY, value);
}


export function loadClips() {
  const value = read(CLIPS_KEY, null);
  if (!value || typeof value !== 'object' || !Array.isArray(value.items)) {
    return { version: 1, items: [] };
  }
  return value;
}

export function saveClips(value) {
  return write(CLIPS_KEY, value);
}

export function loadPov() {
  const value = read(POV_KEY, null);
  if (!value || typeof value !== 'object' || typeof value.stories !== 'object') {
    return { version: 1, stories: {} };
  }
  return value;
}

export function savePov(value) {
  return write(POV_KEY, value);
}
