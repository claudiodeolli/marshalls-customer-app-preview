// Thin wrapper around the browser SpeechRecognition API. Chrome/Edge expose
// this as webkitSpeechRecognition. The API is optional: if it is missing, the
// app falls back to listen-only shadowing and local recording.
//
// The cloud service behind Chrome's recognizer is not available in every
// Chromium build (Brave, embedded browsers, managed machines, blocked
// networks) and fails with a "network" error. Newer Chrome/Edge versions can
// run recognition on-device; we probe that path and use it as a fallback.

function recognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isLiveSpeechSupported() {
  return Boolean(recognitionCtor());
}

/**
 * Probe the recognizer without opening the microphone.
 * Returns { supported, cloud, onDevice } where onDevice is one of
 * 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unknown'.
 */
export async function probeLiveSpeech(lang = 'en-US') {
  const Recognition = recognitionCtor();
  if (!Recognition) {
    return { supported: false, cloud: false, onDevice: 'unavailable' };
  }
  if (typeof Recognition.available !== 'function') {
    return { supported: true, cloud: true, onDevice: 'unavailable' };
  }
  const probe = (options) =>
    Promise.race([
      Recognition.available(options),
      new Promise((resolve) => {
        window.setTimeout(() => resolve('unknown'), 2500);
      }),
    ]);
  try {
    const status = await probe({ langs: [lang], processLocally: true });
    return { supported: true, cloud: true, onDevice: status || 'unavailable' };
  } catch {
    try {
      const status = await probe({ langs: [lang] });
      return { supported: true, cloud: true, onDevice: status || 'unavailable' };
    } catch {
      return { supported: true, cloud: true, onDevice: 'unknown' };
    }
  }
}

/** Download the on-device language pack. Must be called from a user gesture. */
export async function installLiveSpeechLanguage(lang = 'en-US') {
  const Recognition = recognitionCtor();
  if (!Recognition || typeof Recognition.install !== 'function') return false;
  try {
    return await Recognition.install({ langs: [lang] });
  } catch {
    return false;
  }
}

export function createLiveRecognizer({
  lang = 'en-US',
  onDevice = false,
  onResult,
  onError,
  onEnd,
} = {}) {
  const Recognition = recognitionCtor();
  if (!Recognition) return null;

  let recognition;
  try {
    recognition = new Recognition();
  } catch {
    return null;
  }

  recognition.lang = lang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  if (onDevice) {
    try {
      recognition.processLocally = true;
    } catch {
      // Old Chromium: keep the cloud path.
    }
  }

  recognition.onresult = (event) => {
    let finalChunk = '';
    let interim = '';
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const text = result[0]?.transcript || '';
      if (result.isFinal) finalChunk += ` ${text}`;
      else interim += ` ${text}`;
    }
    onResult?.({
      finalChunk: finalChunk.replace(/\s+/g, ' ').trim(),
      interim: interim.replace(/\s+/g, ' ').trim(),
    });
  };

  recognition.onerror = (event) => {
    onError?.(event.error || 'speech-error');
  };

  recognition.onend = () => {
    onEnd?.();
  };

  return {
    start() {
      recognition.start();
    },
    stop() {
      try {
        recognition.stop();
      } catch {
        // Already stopped.
      }
    },
    abort() {
      try {
        recognition.abort();
      } catch {
        // Already stopped.
      }
    },
  };
}
