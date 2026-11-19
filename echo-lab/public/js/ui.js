// Rendering for the study-poster UI. Every value from YouTube, localStorage
// or the learner is escaped before it becomes HTML.

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function formatPrecise(milliseconds) {
  const value = Math.max(0, Number(milliseconds) || 0);
  const totalSeconds = value / 1000;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const centis = Math.floor((value % 1000) / 10);
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function formatDuration(seconds) {
  const value = Math.max(0, Number(seconds) || 0);
  return `${value.toFixed(1).replace('.', ',')} s`;
}

export function formatPercent(value) {
  const number = Number(value) || 0;
  if (Math.abs(number - Math.round(number)) < 0.05) return `${Math.round(number)}%`;
  return `${number.toFixed(1).replace('.', ',')}%`;
}

export function formatWords(count) {
  return `${count} palavra${count === 1 ? '' : 's'}`;
}

export function scoreTone(value) {
  if (value >= 85) return 'ok';
  if (value >= 60) return 'mid';
  return 'low';
}

export function liveStatus(live) {
  if (!live?.supported) return { text: 'Reconhecimento indisponível', tone: 'is-error' };
  if (live.micStarting) return { text: 'Ligando microfone…', tone: 'is-live' };
  if (live.error) return { text: 'Microfone com erro', tone: 'is-error' };
  if (live.ending) return { text: 'Finalizando…', tone: 'is-live' };
  if (live.paused) return { text: 'Pausado', tone: 'is-paused' };
  if (live.micOn && live.retryTimer) return { text: 'Reconectando…', tone: 'is-live' };
  if (live.micOn && live.listening && live.processing === 'device') {
    return { text: 'Ouvindo você (no dispositivo)', tone: 'is-live' };
  }
  if (live.micOn && live.listening) return { text: 'Ouvindo você', tone: 'is-live' };
  if (live.micOn) return { text: 'Ligando microfone…', tone: 'is-live' };
  return { text: 'Microfone desligado', tone: 'is-off' };
}

function renderWordTool(word, className, attrs = '', display = word, { anki = true } = {}) {
  const clean = String(word ?? '').trim();
  const label = escapeHtml(clean);
  const hit = anki
    ? `data-anki-word="${label}" aria-label="Adicionar ${label} ao Anki"`
    : `data-speak="${label}" aria-label="Ouvir ${label}"`;
  const ankiAction = anki
    ? `<button class="word-menu-btn" type="button" data-anki-word="${label}" title="Adicionar ${label} ao Anki">${icon(
        'plus',
      )}<span>Anki</span></button>`
    : '';
  return `<span class="word-tool">
    <button class="word-hit ${className}" type="button" ${hit} ${attrs}>${escapeHtml(
      display,
    )}</button>
    <span class="word-menu" role="group" aria-label="Ações para ${label}">
      <button class="word-menu-btn" type="button" data-speak="${label}" title="Ouvir ${label}">${icon(
        'speak',
      )}<span>Ouvir</span></button>
      ${ankiAction}
    </span>
  </span>`;
}

export function renderLiveReference(reference, expectedCount = 0, result = null, queued = null) {
  const words = reference?.words || [];
  if (!words.length) {
    return '<span class="dim">Sem fala nesta linha.</span>';
  }
  const statuses = result?.alignedRef || [];
  return words
    .map((word, index) => {
      let className = 'kw live-pending';
      if (result && index < expectedCount) {
        const status = statuses[index]?.status;
        className = status === 'correct' ? 'kw live-ok' : 'kw live-fix';
      }
      const isQueued = Boolean(queued?.has?.(String(word.display || '').toLowerCase()));
      if (isQueued) className += ' is-queued';
      return renderWordTool(
        word.display,
        className,
        `data-start="${word.startMs}" data-end="${word.endMs}"`,
        word.display,
        { anki: false },
      );
    })
    .join(' ');
}

export function renderLiveAttempt(recognized, result, micOn) {
  const text = String(recognized || '').trim();
  if (!text) {
    return micOn
      ? '<span class="live-empty">Fale junto com o vídeo…</span>'
      : '<span class="live-empty">Ligue o microfone para ver sua fala aqui.</span>';
  }
  if (!result?.alignedUser?.length) {
    return text
      .split(/\s+/)
      .slice(0, 80)
      .map((word) => `<span class="w">${escapeHtml(word)}</span>`)
      .join(' ');
  }
  return result.alignedUser
    .map((item) => {
      if (item.status === 'correct') {
        return `<span class="w correct">${escapeHtml(item.word)}</span>`;
      }
      if (item.status === 'wrong') {
        return `<span class="w wrong" title="esperado: ${escapeHtml(item.expected || '')}">${escapeHtml(
          item.word,
        )}</span>`;
      }
      return `<span class="w extra" title="não estava na linha">${escapeHtml(item.word)}</span>`;
    })
    .join(' ');
}

export function icon(name) {
  const map = {
    play: '<path d="M9 6.2v11.6L18 12 9 6.2Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    pause: '<path d="M8.5 6v12M15.5 6v12" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    check: '<path d="m4.5 12.5 4.6 4.6L19.5 6.5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    repeat: '<path d="M4 12a8 8 0 0 1 13.8-5.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.8 5.5M4 20v-4.5h4.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    arrow: '<path d="M4 12h15M13.5 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    mic: '<path d="M12 3.5a2.6 2.6 0 0 1 2.6 2.6v5.2a2.6 2.6 0 0 1-5.2 0V6.1A2.6 2.6 0 0 1 12 3.5Z" stroke="currentColor" stroke-width="2"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3.5M9 20.5h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    speak:
      '<path d="M4 10v4h3.2l4.1 3V7l-4.1 3H4Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M15 9.2a4 4 0 0 1 0 5.6M17.8 6.5a7.5 7.5 0 0 1 0 11" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    download:
      '<path d="M12 4v10M7.6 10.6 12 15l4.4-4.4M5 19h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    stop: '<rect x="7" y="7" width="10" height="10" stroke="currentColor" stroke-width="2" fill="none"/>',
    eye: '<path d="M2.8 12s3.5-6 9.2-6 9.2 6 9.2 6-3.5 6-9.2 6-9.2-6-9.2-6Z" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="2.6" stroke="currentColor" stroke-width="1.9"/>',
    copy: '<rect x="8.5" y="8.5" width="10.5" height="10.5" stroke="currentColor" stroke-width="1.9"/><path d="M15.5 8.5v-3H5v10.5h3.5" stroke="currentColor" stroke-width="1.9"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${map[name] || ''}</svg>`;
}

export function renderRecent(items) {
  if (!items.length) return '';
  return items
    .map(
      (item) => `
      <li>
        <button class="recent-row" type="button" data-action="open-recent" data-video-id="${escapeHtml(item.videoId)}">
          <span class="recent-title">${escapeHtml(item.title || item.videoId)}</span>
          <span class="recent-score ${item.accuracy == null ? 'is-empty' : ''}">${
            item.accuracy != null ? `${Math.round(item.accuracy)}%` : 'Novo'
          }</span>
        </button>
      </li>`,
    )
    .join('');
}

export function renderResumeCard(session) {
  if (!session) return '';
  const history = Array.isArray(session.history) ? session.history : [];
  const average = history.length
    ? history.reduce((sum, item) => sum + (Number(item.accuracy) || 0), 0) / history.length
    : null;
  return `
    <p class="resume-meta">Sessão salva · ${formatPrecise(session.positionMs || 0)}</p>
    <h3 class="resume-title">${escapeHtml(session.title || 'Vídeo')}</h3>
    <p class="resume-meta">${history.length} trecho${history.length === 1 ? '' : 's'}${
      average != null ? ` · média ${formatPercent(average)}` : ''
    }</p>
    <p class="ready-copy">Continue de onde parou, no ponto ${formatPrecise(session.positionMs || 0)}.</p>
    <div class="resume-actions">
      <button class="btn btn-primary" type="button" data-action="resume-session">Continuar</button>
      <button class="text-link" type="button" data-action="discard-session">Descartar</button>
    </div>`;
}

export function renderReadySkeleton() {
  return `
    <div class="loading-sheet" aria-label="Carregando vídeo">
      <p class="ready-copy">Buscando as legendas e montando os tempos por palavra…</p>
      <div class="loading-line"></div>
    </div>`;
}

export function renderReadyCard({ transcript, settings, startInfo }) {
  const timing =
    transcript.timing === 'asr-aligned'
      ? `Tempos por palavra · ${Math.round((transcript.alignment?.coverage || 0) * 100)}% alinhado ao ASR`
      : transcript.timing === 'asr'
        ? 'Tempos por palavra da faixa automática'
        : 'Tempos estimados dentro da frase';
  const source = transcript.source === 'manual' ? 'Legenda oficial' : 'Transcrição automática';
  const trackOptions = (transcript.tracks || [])
    .map(
      (track) =>
        `<option value="${escapeHtml(track.key)}" ${track.key === transcript.selectedTrack?.key ? 'selected' : ''}>${escapeHtml(
          `${track.name || track.languageCode} — ${track.kind === 'asr' ? 'automática' : 'oficial'}`,
        )}</option>`,
    )
    .join('');
  const warnings = (transcript.warnings || [])
    .map(
      (warning) =>
        `<div class="notice"><strong>Aviso</strong>${escapeHtml(warning)}</div>`,
    )
    .join('');
  const startCopy =
    startInfo?.adjusted && startInfo.reason === 'first-word'
      ? 'ajustado para a primeira fala'
      : startInfo?.adjusted
        ? 'ajustado para não cortar palavra'
        : 'conforme informado';
  const thumb = transcript.videoId
    ? `<div class="ready-thumb"><img src="https://i.ytimg.com/vi/${escapeHtml(
        encodeURIComponent(transcript.videoId),
      )}/mqdefault.jpg" alt="" loading="lazy" onerror="this.closest('.ready-thumb').classList.add('is-empty')" /></div>`
    : '<div class="ready-thumb is-empty"></div>';
  const roleplay = settings.mode === 'roleplay';
  const paceLine = roleplay ? 'pausa manual' : `${settings.intervalSec} s por trecho`;

  return `
    <div class="ready-top">
      ${thumb}
      <div class="ready-info">
        <h2 class="ready-title">${escapeHtml(transcript.title || transcript.videoId)}</h2>
        <p class="ready-meta">${escapeHtml(transcript.author || 'YouTube')} · ${formatClock(
          (transcript.durationMs || 0) / 1000,
        )} · ${formatWords(transcript.wordCount || transcript.words.length)}</p>
      </div>
    </div>
    <p class="ready-source-line">${escapeHtml(source)} · ${escapeHtml(timing)} · ${escapeHtml(
      paceLine,
    )}</p>
    <div class="ready-grid">
      <label class="field">
        <span>Faixa de legenda</span>
        <select id="ready-track">${trackOptions}</select>
      </label>
      <div class="ready-start">
        <span>Começa em</span>
        <strong>${formatPrecise(startInfo?.startMs || 0)}</strong>
        <small>${escapeHtml(startCopy)}</small>
      </div>
    </div>
    ${warnings}
    <div class="ready-actions">
      <button class="btn btn-primary" type="button" data-action="start-session">
        Começar sessão ${icon('arrow')}
      </button>
      ${
        roleplay
          ? ''
          : '<button class="btn btn-secondary" type="button" data-action="smart-start">Treino de 10 min</button>'
      }
      <button class="text-link" type="button" data-action="back-setup">Trocar vídeo</button>
    </div>`;
}

function renderUserDiff(result) {
  if (!result.alignedUser?.length) {
    return '<span class="dim">(sem resposta)</span>';
  }
  return result.alignedUser
    .map((item, index) => {
      const delay = Math.min(index, 12);
      if (item.status === 'correct') {
        return `<span class="w correct" style="--i:${delay}">${escapeHtml(item.word)}</span>`;
      }
      if (item.status === 'wrong') {
        return `<span class="w wrong" style="--i:${delay}" title="esperado: ${escapeHtml(item.expected || '')}">${escapeHtml(
          item.word,
        )}</span>`;
      }
      return `<span class="w extra" style="--i:${delay}" title="não estava no trecho">${escapeHtml(item.word)}</span>`;
    })
    .join(' ');
}

function renderRefDiff(result, queued = null, words = null) {
  if (!result.alignedRef?.length) {
    return '<span class="dim">(sem fala no trecho)</span>';
  }
  return result.alignedRef
    .map((item, index) => {
      const delay = Math.min(index, 12);
      const isQueued = Boolean(queued?.has?.(String(item.word || '').toLowerCase()));
      const extra = `${isQueued ? ' is-queued' : ''}`;
      const timing = Array.isArray(words) ? words[index] : null;
      const hasTiming =
        timing && Number.isFinite(timing.startMs) && Number.isFinite(timing.endMs);
      const attrs = `style="--i:${delay}"${
        hasTiming
          ? ` data-start="${timing.startMs}" data-end="${timing.endMs}"`
          : ''
      }`;
      if (item.status === 'correct') {
        return renderWordTool(item.word, `w correct${extra}`, attrs);
      }
      if (item.status === 'wrong') {
        return renderWordTool(item.word, `w note${extra}`, attrs);
      }
      return renderWordTool(item.word, `w missing${extra}`, attrs);
    })
    .join(' ');
}

export function renderDiffBlocks(result, { showCopy = true, queued = null, words = null, labels = null } = {}) {
  const refLabel = labels?.ref || 'Linha do vídeo';
  const userLabel = labels?.user || 'Sua tentativa';
  return `
    <div class="diff-compare">
      <div class="diff-block">
        <div class="diff-label">
          <span>${escapeHtml(refLabel)}
            <button class="text-link diff-speak" type="button" data-action="speak-line" data-speak-text="${escapeHtml(
              result.refText || '',
            )}">ouvir</button>
            <button class="text-link diff-speak" type="button" data-action="speak-line" data-slow="true" data-speak-text="${escapeHtml(
              result.refText || '',
            )}">devagar</button>
          </span>
          ${
            showCopy
              ? '<button class="text-link diff-copy" type="button" data-action="copy-reference">copiar</button>'
              : ''
          }
        </div>
        <div class="diff-text js-ref-line" lang="en">${renderRefDiff(result, queued, words)}</div>
      </div>
      <div class="diff-block">
        <div class="diff-label"><span>${escapeHtml(userLabel)}</span></div>
        <div class="diff-text" lang="en">${renderUserDiff(result)}</div>
      </div>
    </div>`;
}

export function renderShadowWords(reference) {
  if (!reference?.words?.length) {
    return '<span class="dim">Sem fala neste trecho.</span>';
  }
  return reference.words
    .map(
      (word) =>
        `<span class="kw" data-start="${word.startMs}" data-end="${word.endMs}">${escapeHtml(word.display)}</span>`,
    )
    .join(' ');
}

function exerciseHead({ title, sub }) {
  return `
    <div class="exercise-head">
      <div>
        <h2 class="exercise-title">${title}</h2>
        ${sub ? `<p class="exercise-sub">${sub}</p>` : ''}
      </div>
    </div>`;
}

function renderClozeHint(cloze, answers = {}) {
  if (!cloze?.items?.length) return '';
  let blankNumber = 0;
  const words = cloze.items
    .map((item) => {
      if (item.hidden) {
        blankNumber += 1;
        const value = answers[String(item.startMs)] ?? '';
        const width = Math.min(170, Math.max(52, String(item.display || '').length * 9 + 18));
        return `<input class="cloze-input" type="text" data-cloze-start="${item.startMs}" value="${escapeHtml(
          value,
        )}" style="width:${width}px" aria-label="Lacuna ${blankNumber}" lang="en" spellcheck="false" autocomplete="off" autocapitalize="off" />`;
      }
      return `<span class="cloze-word" data-speak="${escapeHtml(item.display)}" title="Ouvir palavra">${escapeHtml(
        item.display,
      )}</span>`;
    })
    .join(' ');
  return `
    <div class="cloze-hint">
      <span class="cloze-hint-label">preencha só as lacunas · toque numa palavra para ouvir</span>
      <p class="cloze-line" id="cloze-line" lang="en">${words}</p>
    </div>`;
}

function renderDictationPanel(ctx, paused) {
  const { startMs, cutMs, answer, intervalSec, mode, cloze, clozeAnswers } = ctx;
  const clozeMode = mode === 'cloze';
  const range = paused
    ? `${formatPrecise(startMs)} → ${formatPrecise(cutMs)} · ${formatDuration((cutMs - startMs) / 1000)}`
    : 'O campo está aberto. A referência fecha na pausa.';
  const phase = paused ? 'answering' : 'playing';
  const blankTotal = cloze?.hiddenCount || 0;

  return `
    <div class="exercise is-${phase} ${clozeMode ? 'is-cloze' : ''}">
      <div class="exercise-head">
        <div>
          <h2 class="exercise-title" id="dictation-title">${
            paused
              ? clozeMode
                ? 'Sua vez! Complete as lacunas'
                : 'Sua vez! Escreva o que ouviu'
              : `Pausa em <span id="countdown">${formatDuration(intervalSec)}</span>`
          }</h2>
          <p class="exercise-sub" id="dictation-sub">${
            clozeMode ? 'Ouça a linha e preencha apenas os campos em branco.' : range
          }</p>
        </div>
      </div>
      <div class="exercise-body">
        ${
          clozeMode
            ? renderClozeHint(cloze, clozeAnswers || {})
            : `<textarea id="answer-input" aria-label="Sua transcrição do trecho" lang="en" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${
                paused
                  ? 'Escreva aqui o que você entendeu…'
                  : 'Pode começar a escrever enquanto o vídeo toca…'
              }">${escapeHtml(answer || '')}</textarea>`
        }
        <div class="answer-foot">
          <span>${
            clozeMode
              ? '<kbd>Enter</kbd> corrige · preencha só as lacunas'
              : `<kbd>Enter</kbd> ${
                  paused ? 'envia' : 'aguarda a pausa'
                } · <kbd>Shift</kbd>+<kbd>Enter</kbd> nova linha`
          }</span>
          <span class="answer-count" id="answer-count">${
            clozeMode ? `0 de ${blankTotal} lacuna${blankTotal === 1 ? '' : 's'}` : '0 palavras'
          }</span>
        </div>
        <div class="exercise-actions" id="dictation-actions">
          <button id="check-btn" class="btn btn-primary" type="button" data-action="check" ${
            paused ? '' : 'disabled aria-disabled="true"'
          }>
            ${icon('check')} <span id="check-label">${
              paused ? (clozeMode ? 'Corrigir' : 'Enviar') : 'Aguarda a pausa'
            }</span>
          </button>
          ${
            paused
              ? `<button class="text-link" type="button" data-action="replay">${icon('repeat')} Ouvir de novo</button>
                 <button class="text-link" type="button" data-action="replay-slow">Ouvir devagar</button>`
              : `<button class="btn btn-secondary" type="button" data-action="pause-now">${icon('pause')} Pausar agora</button>`
          }
        </div>
      </div>
    </div>`;
}

function renderShadowing(ctx) {
  const { reference, shadow, startMs, cutMs, live, queued } = ctx;
  const supported = shadow?.supported !== false;
  const recording = Boolean(shadow?.recording);
  const audioUrl = shadow?.audioUrl || '';
  const state = live || {};
  const status = liveStatus(state);
  const result = state.result || null;
  const score = result ? Math.round(result.accuracy) : null;
  const lineCount = state.lines?.length || 1;
  const lineNumber = (state.lineIndex || 0) + 1;
  const delaySeconds = Number(state.delayMs ?? 800) / 1000;
  const delays = [0, 0.5, 0.8, 1.2, 1.8, 2.5];
  const languages = [
    ['en-US', 'inglês US'],
    ['en-GB', 'inglês UK'],
    ['en-AU', 'inglês AU'],
  ];
  const delayLabel = (value) =>
    value === 0 ? '0 s' : `${String(value).replace('.', ',')} s`;
  const guided = state.guided || {};
  const guidedSteps = [
    {
      short: 'ouvir',
      copy: 'Ouça a linha uma vez, sem texto e sem microfone.',
      action: 'ouvir sem texto',
    },
    {
      short: 'ler',
      copy: 'Leia a linha em voz alta no seu ritmo. O vídeo fica pausado e o app não interfere.',
      action: null,
    },
    {
      short: 'com texto',
      copy: 'Repita junto com o áudio e com o texto na tela.',
      action: 'falar com o texto',
    },
    {
      short: 'sem texto',
      copy: 'Repita a mesma linha sem o texto. Confie no ouvido.',
      action: 'falar sem texto',
    },
    {
      short: 'comparar',
      copy: 'Mostre o resultado, compare a nota e as palavras antes de seguir.',
      action: 'ver resultado',
    },
  ];
  const guidedStep = guided.active
    ? Math.min(Math.max(Number(guided.step) || 0, 0), guidedSteps.length - 1)
    : 0;
  const guidedInfo = guidedSteps[guidedStep];
  const guidedActive = Boolean(guided.active);
  const guidedLock = guidedActive ? 'disabled aria-disabled="true"' : '';
  const reviewLocked =
    guidedActive && guidedStep === guidedSteps.length - 1 && !guided.revealed;
  const stepFive = guidedStep === guidedSteps.length - 1;
  const primaryAction = stepFive
    ? guided.revealed
      ? { action: 'guided-next', label: 'próxima linha' }
      : { action: 'guided-do', label: 'ver resultado' }
    : guidedInfo.action
      ? { action: 'guided-do', label: guidedInfo.action }
      : { action: 'guided-next', label: 'próximo passo' };
  const secondaryAction = stepFive
    ? guided.revealed
      ? { action: 'guided-hide', label: 'esconder resultado' }
      : { action: 'guided-next', label: 'próxima linha' }
    : guidedInfo.action
      ? { action: 'guided-next', label: 'próximo passo' }
      : null;

  return `
    <div class="exercise is-shadowing live-exercise ${reviewLocked ? 'is-review-locked' : ''}">
      <div class="exercise-head live-head">
        <div>
          <h2 class="exercise-title">Shadowing ao vivo</h2>
          <p class="exercise-sub" id="live-range">${formatPrecise(startMs)} → ${formatPrecise(cutMs)} · ${formatDuration(
            (cutMs - startMs) / 1000,
          )}</p>
        </div>
        <div class="live-score ${result ? '' : 'is-empty'} ${shadow?.hideScore ? 'is-hidden' : ''}" id="live-score" aria-label="Precisão ao vivo">
          <span id="live-score-value">${result ? score : '—'}</span><small id="live-score-unit" ${
            result ? '' : 'hidden'
          }>%</small>
        </div>
      </div>

      <div class="live-toolbar">
        <div class="live-toolbar-main" role="group" aria-label="Microfone e reprodução">
          <button id="live-mic" class="btn live-mic ${state.micOn ? 'is-on' : 'btn-primary'}" type="button" data-action="shadow-play" aria-pressed="${
            state.micOn ? 'true' : 'false'
          }" ${guidedLock}>
            ${icon('mic')} <span class="live-mic-label">${state.micOn ? 'Microfone ligado' : 'Ligar microfone'}</span>
          </button>
          <button class="btn btn-secondary" type="button" id="live-pause" data-action="live-pause" ${guidedLock}>
            <span class="live-pause-label">${state.paused ? 'Retomar' : 'Pausar'}</span>
          </button>
          ${
            (state.deviceStatus === 'downloadable' || state.deviceStatus === 'downloading') &&
            state.deviceHint
              ? `<button class="btn btn-secondary live-device-btn" type="button" data-action="live-device" ${
                  guidedActive ? 'disabled aria-disabled="true"' : ''
                }>${icon('download')} ${
                  state.deviceStatus === 'downloading' ? 'Baixando reconhecimento…' : 'Usar reconhecimento local'
                }</button>`
              : ''
          }
        </div>
        <div class="live-toolbar-options" role="group" aria-label="Ajustes do reconhecimento">
          <label class="mini-select">atraso
            <select id="live-delay" aria-label="Atraso da fala" ${guidedLock}>
              ${delays
                .map(
                  (value) =>
                    `<option value="${value}" ${Math.abs(delaySeconds - value) < 0.01 ? 'selected' : ''}>${delayLabel(
                      value,
                    )}</option>`,
                )
                .join('')}
            </select>
          </label>
          <label class="mini-select">idioma
            <select id="live-lang" aria-label="Idioma do reconhecimento" ${guidedLock}>
              ${languages
                .map(
                  ([value, label]) =>
                    `<option value="${value}" ${state.lang === value ? 'selected' : ''}>${label}</option>`,
                )
                .join('')}
            </select>
          </label>
        </div>
        <div class="live-toolbar-links" role="group" aria-label="Exibição da linha">
          <button class="text-link" type="button" id="live-blur" data-action="shadow-blur" ${guidedLock}>${
            shadow?.blurred ? 'mostrar texto' : 'esconder texto'
          }</button>
          <button class="text-link" type="button" id="live-score-toggle" data-action="shadow-score" ${guidedLock}>${
            shadow?.hideScore ? 'mostrar nota' : 'esconder nota'
          }</button>
          <button class="text-link" type="button" data-action="shadow-restart" ${guidedLock}>começar do início</button>
        </div>
      </div>

      <div class="live-line-tools">
        <button class="text-link" type="button" data-action="live-prev" ${guidedLock}>linha anterior</button>
        <button class="text-link" type="button" data-action="live-repeat" ${guidedLock}>repetir linha</button>
        <button class="text-link" type="button" data-action="live-repeat-slow" ${guidedLock}>repetir devagar</button>
        <button class="text-link" type="button" data-action="live-normal-speed" id="live-normal-speed" hidden ${guidedLock}>voltar ao normal</button>
        <button class="text-link" type="button" data-action="guided-toggle">${
          guided.active ? 'sair do roteiro' : 'roteiro guiado'
        }</button>
      </div>

      ${
        guided.active
          ? `<div class="guided-strip">
        <div class="guided-head">
          <span class="guided-label">roteiro guiado</span>
          <span class="guided-count">${guidedStep + 1} de ${guidedSteps.length}</span>
        </div>
        <ol class="guided-steps">
          ${guidedSteps
            .map(
              (step, index) =>
                `<li class="${index === guidedStep ? 'is-current' : ''} ${
                  index < guidedStep ? 'is-done' : ''
                }"><span>${index + 1}</span>${step.short}</li>`,
            )
            .join('')}
        </ol>
        <p class="guided-copy">${guidedInfo.copy}</p>
        <div class="guided-actions">
          <button class="btn btn-primary" type="button" data-action="${primaryAction.action}">${
            primaryAction.label
          }</button>
          ${
            secondaryAction
              ? `<button class="text-link" type="button" data-action="${secondaryAction.action}">${secondaryAction.label}</button>`
              : ''
          }
        </div>
        <p class="guided-note">o roteiro controla o player · saia para liberar os controles</p>
      </div>`
          : ''
      }

      ${
        reviewLocked
          ? `<div class="review-locked">
        <strong>Resultado escondido</strong>
        <p>Clique em “ver resultado” para mostrar a nota, as palavras e o ritmo desta linha.</p>
      </div>`
          : ''
      }

      <div class="live-status-row">
        <span class="live-state ${status.tone}" id="live-status">
          <span class="live-dot" aria-hidden="true"></span>
          <span class="live-status-text">${status.text}</span>
        </span>
        <span class="live-privacy">${
          state.supported
            ? state.processing === 'device'
              ? 'Reconhecimento de fala no dispositivo; o áudio não sai do navegador. A gravação local fica no dispositivo.'
              : 'O reconhecimento ao vivo usa o serviço de fala do navegador e pode processar o áudio na nuvem; a gravação local fica no dispositivo.'
            : 'Reconhecimento ao vivo indisponível neste navegador. Use Chrome/Edge ou grave sua voz.'
        }</span>
      </div>

      <div class="diff-compare live-compare">
        <div class="diff-block">
          <div class="diff-label">
            <span>Linha do vídeo
              <button class="text-link diff-speak" type="button" data-action="speak-line" data-speak-text="${escapeHtml(
                reference?.text || '',
              )}">ouvir</button>
              <button class="text-link diff-speak" type="button" data-action="speak-line" data-slow="true" data-speak-text="${escapeHtml(
                reference?.text || '',
              )}">devagar</button>
            </span>
            <span class="live-line-label" id="live-line-label">linha ${lineNumber} de ${lineCount}</span>
          </div>
          <div class="shadow-text live-text ${shadow?.blurred ? 'blurred' : ''}" id="shadow-text" lang="en">${renderLiveReference(
            reference,
            state.expectedCount || 0,
            result,
            queued,
          )}</div>
          <p class="anki-hint-line">clique em uma palavra para ouvir; o shadowing não envia palavras ao Anki</p>
        </div>
        <div class="diff-block">
          <div class="diff-label">
            <span>Você disse</span>
            <span class="live-words" id="live-words">${
              result ? `${result.correct} de ${result.total}` : '—'
            }</span>
          </div>
          <div class="diff-text live-attempt" id="live-attempt" lang="en">${renderLiveAttempt(
            state.recognized,
            result,
            state.micOn,
          )}</div>
        </div>
      </div>

      <div class="live-progress" aria-hidden="true"><span id="live-bar"></span></div>

      <div class="live-rhythm" id="live-rhythm">
        <span class="rhythm-badge is-mid" id="live-rhythm-badge">coletando</span>
        <span><b id="live-latency">—</b> desvio</span>
        <span><b id="live-wpm">—</b> pal/min</span>
        <span><b id="live-pauses">—</b> pausas</span>
      </div>

      <p class="live-error" id="live-error" ${state.error ? '' : 'hidden'}>${escapeHtml(
        state.error || '',
      )}</p>

      ${
        recording || audioUrl
          ? `<div class="record-panel ${recording ? 'recording' : ''}">
        <div class="record-head">
          <span>${recording ? '<span class="record-dot"></span>gravando sua voz' : 'sua voz'}</span>
          <span>${state.supported ? 'pausa o reconhecimento ao vivo' : 'só gravação local'}</span>
        </div>
        ${
          supported
            ? recording
              ? `<button class="btn btn-secondary" type="button" data-action="record-stop" ${guidedLock}>${icon('stop')} Parar gravação</button>`
              : `<button class="text-link" type="button" data-action="record-start" ${guidedLock}>${icon('mic')} gravar de novo</button>`
            : ''
        }
        ${
          audioUrl
            ? `<audio controls src="${escapeHtml(audioUrl)}"></audio><p class="record-note">Compare sua pronúncia com a linha original.</p>`
            : ''
        }
      </div>`
          : supported
            ? `<div class="record-quiet"><button class="text-link" type="button" data-action="record-start" ${guidedLock}>${icon('mic')} gravar minha voz (opcional)</button></div>`
            : ''
      }
    </div>`;
}

function roleplayLine(prompt) {
  const words = prompt?.words || [];
  if (!words.length) {
    return '<span class="dim">Sem fala neste ponto.</span>';
  }
  return words
    .map(
      (word) =>
        `<span class="rw" data-start="${word.startMs}" data-end="${word.endMs}">${escapeHtml(
          word.display,
        )}</span>`,
    )
    .join(' ');
}

function roleplayQuote(prompt) {
  return `<div class="roleplay-quote">
    <div class="roleplay-quote-head">
      <span class="mono-label">o que foi dito</span>
      <button class="text-link" type="button" data-action="roleplay-replay">ouvir a linha</button>
    </div>
    <p class="roleplay-line" id="roleplay-line" lang="en">${roleplayLine(prompt)}</p>
  </div>`;
}

function roleplayAiNote(aiEnabled) {
  return `<p class="roleplay-note ${aiEnabled ? '' : 'is-muted'}">${
    aiEnabled
      ? 'A IA corrige sentido e gramática e sugere uma versão mais natural assim que você enviar.'
      : 'Correção por IA desligada neste servidor. A conferência local continua funcionando.'
  }</p>`;
}

function renderRoleplayIdle(ctx) {
  return `
    <div class="exercise is-roleplay-idle">
      ${exerciseHead({
        title: 'Roleplay — responda ao que foi dito',
        sub: 'Você controla a pausa. Fale ou digite sua resposta e receba a correção.',
      })}
      <div class="exercise-body">
        <p class="panel-copy">
          Comece o vídeo e pause quando quiser responder. O app pega a última fala,
          você responde como se estivesse na conversa e a IA aponta o que ajustar.
        </p>
        <div class="exercise-actions">
          <button class="btn btn-primary" type="button" data-action="start">${icon('play')} Iniciar roleplay</button>
        </div>
        ${roleplayAiNote(ctx.aiEnabled)}
      </div>
    </div>`;
}

function renderRoleplayPaused(ctx) {
  return `
    <div class="exercise is-roleplay-paused">
      ${exerciseHead({
        title: 'Roleplay pausado',
        sub: `${formatPrecise(ctx.startMs)} → ${formatPrecise(ctx.cutMs)}`,
      })}
      <div class="exercise-body center">
        <p class="panel-copy">Retome de onde parou para ouvir a próxima fala.</p>
        <div class="exercise-actions">
          <button class="btn btn-primary" type="button" data-action="roleplay-resume">${icon('play')} Retomar roleplay</button>
          <button class="text-link" type="button" data-action="exit">Sair</button>
        </div>
      </div>
    </div>`;
}

function renderRoleplayPlaying(ctx) {
  return `
    <div class="exercise is-roleplay-playing">
      ${exerciseHead({
        title: 'Ouça e pause quando for responder',
        sub: `${formatPrecise(ctx.startMs)} → ${formatPrecise(ctx.cutMs)}`,
      })}
      <div class="exercise-body">
        <p class="panel-copy">
          O vídeo não pausa sozinho no roleplay. Use o play/pause ou o botão abaixo
          quando quiser responder ao que acabou de ser dito.
        </p>
        <div class="exercise-actions">
          <button class="btn btn-primary" type="button" data-action="roleplay-pause">${icon('pause')} Pausar e responder</button>
        </div>
        ${roleplayAiNote(ctx.aiEnabled)}
      </div>
    </div>`;
}

function roleplayLocalLine(local) {
  if (!local?.ready) return '';
  const bits = [
    `${local.words} palavra${local.words === 1 ? '' : 's'}`,
    local.sentences ? `${local.sentences} frase${local.sentences === 1 ? '' : 's'}` : '',
  ].filter(Boolean);
  const notes = [];
  if (local.echo) notes.push('Sua resposta repete a linha do vídeo — tente responder com suas palavras.');
  if (local.tooShort) notes.push('Resposta curta: uma frase completa soa mais natural.');
  return `<p class="roleplay-local">${escapeHtml(bits.join(' · '))}${
    notes.length ? ` — ${escapeHtml(notes.join(' '))}` : ''
  }</p>`;
}

function roleplayCoachBlock(ctx) {
  const rp = ctx.roleplay || {};
  if (!ctx.aiEnabled) {
    return `<div class="roleplay-ai is-off">
      <span class="tag tag-paper">IA desligada</span>
      <p class="roleplay-note is-muted">Correção por IA desligada. A conferência local acima continua valendo.</p>
    </div>`;
  }
  if (rp.status === 'loading') {
    return `<div class="roleplay-ai is-loading">
      <span class="tag tag-ink">IA</span>
      <p class="roleplay-note">Corrigindo sua resposta…</p>
      <span class="loading-line" aria-hidden="true"></span>
    </div>`;
  }
  if (rp.status === 'error') {
    return `<div class="roleplay-ai is-error">
      <span class="tag tag-orange">IA indisponível</span>
      <p class="roleplay-note">${escapeHtml(
        rp.error || 'A IA não respondeu agora. Sua resposta e a conferência local continuam aqui.',
      )}</p>
    </div>`;
  }
  const coach = rp.coach;
  if (!coach) return '';
  const label =
    coach.verdict === 'ok'
      ? 'faz sentido'
      : coach.verdict === 'quase'
        ? 'quase lá'
        : 'não responde à linha';
  const tone = coach.verdict === 'ok' ? 'tag-lime' : coach.verdict === 'quase' ? 'tag-yellow' : 'tag-orange';
  return `<div class="roleplay-ai">
    <div class="roleplay-ai-head">
      <span class="tag ${tone}">${label}</span>
      <span class="mono-label">correção da IA</span>
    </div>
    ${coach.corrected ? `<p><b>Corrigido:</b> <span lang="en">${escapeHtml(coach.corrected)}</span></p>` : ''}
    ${coach.natural ? `<p><b>Mais natural:</b> <span lang="en">${escapeHtml(coach.natural)}</span></p>` : ''}
    ${
      coach.suggestions?.length
        ? `<ul class="roleplay-suggestions">${coach.suggestions
            .map((item) => `<li lang="en">${escapeHtml(item)}</li>`)
            .join('')}</ul>`
        : ''
    }
    ${coach.explanation ? `<p class="roleplay-explain">${escapeHtml(coach.explanation)}</p>` : ''}
  </div>`;
}

function renderRoleplayVoice(rp) {
  const listening = Boolean(rp.listening);
  const reply = String(rp.reply || '').trim();
  const bars = Array.from({ length: 7 }, (_, index) => `<span style="--i:${index}"></span>`).join('');
  return `<div class="roleplay-voice ${listening ? 'is-listening' : ''} ${
    reply ? 'has-text' : ''
  }" id="roleplay-voice">
    <button class="voice-orb" id="roleplay-mic" type="button" data-action="roleplay-mic" aria-pressed="${
      listening ? 'true' : 'false'
    }" aria-label="${listening ? 'Parar de ouvir' : 'Falar resposta'}" title="${
      listening ? 'Parar de ouvir' : 'Falar resposta'
    }">
      <span class="voice-ring" aria-hidden="true"></span>
      <span class="voice-ring" aria-hidden="true"></span>
      ${icon('mic')}
    </button>
    <div class="voice-bars" aria-hidden="true">${bars}</div>
    <p class="voice-status" id="roleplay-voice-status" aria-live="polite">${
      listening
        ? 'Ouvindo… fale normalmente.'
        : reply
          ? 'Ouvi isso. Pode enviar ou falar de novo.'
          : 'Toque no microfone e fale sua resposta.'
    }</p>
    <p class="voice-transcript ${reply ? '' : 'is-empty'}" id="roleplay-transcript" lang="en" aria-live="polite">${
      reply ? escapeHtml(reply) : 'Sua fala aparece aqui.'
    }</p>
  </div>`;
}

function renderRoleplayAsk(ctx) {
  const rp = ctx.roleplay || {};
  const voice = rp.answerMode === 'voice';
  const reply = String(rp.reply || '').trim();
  return `
    <div class="exercise is-roleplay-ask">
      ${exerciseHead({
        title: 'Sua vez de responder',
        sub: voice
          ? 'Fale sua resposta. O microfone fica no centro da animação.'
          : 'Escreva sua resposta. Você pode falar em vez de digitar.',
      })}
      ${roleplayQuote(rp.prompt)}
      ${
        voice
          ? renderRoleplayVoice(rp)
          : `<label class="field roleplay-field">
        <span>Sua resposta</span>
        <textarea id="roleplay-answer" class="roleplay-textarea" lang="en" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Responda ao que foi dito…">${escapeHtml(
          rp.reply || '',
        )}</textarea>
      </label>`
      }
      <div class="exercise-actions">
        <button class="btn btn-primary" type="button" data-action="roleplay-submit" ${
          voice && !reply ? 'disabled aria-disabled="true"' : ''
        }>${icon('check')} Enviar resposta</button>
        ${
          voice
            ? '<button class="text-link" type="button" data-action="roleplay-mode-type">Prefiro digitar</button>'
            : `<button class="text-link roleplay-mic" type="button" data-action="roleplay-mode-voice">${icon(
                'mic',
              )} <span class="roleplay-mic-label">Falar resposta</span></button>`
        }
      </div>
      <div class="exercise-actions roleplay-secondary">
        <button class="text-link" type="button" data-action="roleplay-continue">Continuar vídeo</button>
      </div>
      ${roleplayAiNote(ctx.aiEnabled)}
    </div>`;
}

function renderRoleplayReview(ctx) {
  const rp = ctx.roleplay || {};
  return `
    <div class="exercise is-roleplay-review">
      ${exerciseHead({
        title: 'Resposta enviada',
        sub: 'Compare com a linha, veja a correção e siga quando quiser.',
      })}
      ${roleplayQuote(rp.prompt)}
      <div class="roleplay-reply-card">
        <span class="mono-label">você disse</span>
        <p class="roleplay-reply" lang="en">${escapeHtml(rp.reply || '')}</p>
        ${roleplayLocalLine(rp.local)}
      </div>
      ${roleplayCoachBlock(ctx)}
      <div class="exercise-actions">
        <button class="btn btn-primary" type="button" data-action="roleplay-continue">${icon('play')} Continuar vídeo</button>
        <button class="text-link" type="button" data-action="roleplay-retry">Nova resposta</button>
        <button class="text-link" type="button" data-action="roleplay-replay">Ouvir a linha</button>
      </div>
    </div>`;
}

function scoreHeading(result) {
  if (result.perfect) return 'Mandou muito bem!';
  if (result.accuracy >= 85) return 'Quase perfeito.';
  if (result.accuracy >= 60) return 'Boa! Veja o que ajustar.';
  if (result.accuracy >= 35) return 'Vamos com calma.';
  return 'Sem pressa — ouça de novo.';
}

function scoreMessage(result) {
  if (result.cloze) {
    if (result.perfect) return 'Todas as lacunas estão certas.';
    if (result.accuracy >= 60) return 'As lacunas destacadas mostram o que ajustar.';
    return 'Ouça a linha de novo e tente as lacunas que faltaram.';
  }
  if (result.perfect) return 'Nenhuma palavra ficou de fora.';
  if (result.accuracy >= 85) return 'Só um detalhe separa você do trecho completo.';
  if (result.accuracy >= 60) return 'As palavras destacadas mostram onde o ouvido escorregou.';
  if (result.accuracy >= 35) return 'Ouvir o trecho de novo antes de tentar costuma ajudar.';
  return 'Esse trecho estava difícil. Repita o áudio e tente mais uma vez.';
}

export function renderFinishPanel(ctx) {
  const summary = ctx.sessionSummary || {};
  const pending = Array.isArray(ctx.pendingWords) ? ctx.pendingWords : [];
  const decks = Array.isArray(ctx.decks) ? ctx.decks : [];
  const accuracy =
    summary.accuracy === null || summary.accuracy === undefined
      ? '—'
      : `${Math.round(summary.accuracy)}%`;
  const contribution = renderContributionGrid(ctx.contributionSeries || [], {
    streak: ctx.statsStreak || 0,
  });
  const best = summary.best
    ? `<p><b>Melhor:</b> ${Math.round(summary.best.result?.accuracy || 0)}% · ${escapeHtml(
        summary.best.refText || '',
      )}</p>`
    : '';
  const worst = summary.worst && summary.worst !== summary.best
    ? `<p><b>Mais difícil:</b> ${Math.round(summary.worst.result?.accuracy || 0)}% · ${escapeHtml(
        summary.worst.refText || '',
      )}</p>`
    : '';
  const lines = Array.isArray(ctx.finishLines) ? ctx.finishLines : [];
  const filter = ctx.finishFilter === 'all' ? 'all' : 'review';
  const isShadowing = ctx.mode === 'shadowing';
  const lineWord = isShadowing ? 'frase' : 'trecho';
  const lineWordPlural = isShadowing ? 'frases' : 'trechos';
  const linesLabel = isShadowing ? 'suas frases' : 'seus trechos';
  const low = lines
    .filter((line) => line.accuracy != null && line.accuracy < 85)
    .sort((a, b) => a.accuracy - b.accuracy || a.startMs - b.startMs);
  const base = filter === 'all' ? lines : low;
  const limit = Math.max(4, Number(ctx.finishLimit) || 12);
  const shown = base.slice(0, limit);
  const deltas = ctx.finishLineDeltas || {};
  const reviewRow = (line) => {
    const accuracy = line.accuracy;
    const tone = accuracy == null ? 'is-empty' : scoreTone(accuracy);
    const delta = Number(deltas[line.key]);
    return `<li>
      <button class="finish-line" type="button" data-action="line-review-open" data-start="${escapeHtml(
        line.key,
      )}" aria-label="Revisar a frase de ${formatPrecise(line.startMs)}">
        <span class="finish-line-time">${formatPrecise(line.startMs)}</span>
        <span class="finish-line-text" lang="en">${escapeHtml(line.text)}</span>
        ${
          Number.isFinite(delta) && delta !== 0
            ? `<span class="finish-line-delta ${delta > 0 ? 'is-up' : 'is-down'}">${
                delta > 0 ? '+' : ''
              }${Math.round(delta)}</span>`
            : ''
        }
        <span class="finish-line-score ${tone}">${
          accuracy == null ? '—' : `${Math.round(accuracy)}%`
        }</span>
        <svg class="finish-line-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 6 6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </li>`;
  };
  const reviewSection = lines.length
    ? `<section class="finish-review" id="finish-review">
        <div class="finish-review-head">
          <div>
            <span class="mono-label">${linesLabel}</span>
            <h3>${
              low.length
                ? `${low.length} ${low.length === 1 ? lineWord : lineWordPlural} ${
                    low.length === 1 ? 'pede' : 'pedem'
                  } atenção`
                : 'Tudo acima de 85%'
            }</h3>
          </div>
          <div class="finish-review-tabs" role="tablist" aria-label="Filtrar ${lineWordPlural}">
            <button class="finish-review-tab ${filter === 'review' ? 'is-active' : ''}" type="button" data-action="finish-filter" data-filter="review" role="tab" aria-selected="${
              filter === 'review'
            }">Para revisar${low.length ? ` (${low.length})` : ''}</button>
            <button class="finish-review-tab ${filter === 'all' ? 'is-active' : ''}" type="button" data-action="finish-filter" data-filter="all" role="tab" aria-selected="${
              filter === 'all'
            }">Todas (${lines.length})</button>
          </div>
        </div>
        <p class="finish-review-hint">Toque em ${
          isShadowing ? 'uma frase' : 'um trecho'
        } para ouvir no vídeo.</p>
        ${
          shown.length
            ? `<ol class="finish-line-list">${shown.map(reviewRow).join('')}</ol>`
            : '<p class="finish-review-empty">Nada abaixo de 85% nesta sessão. Abra “Todas” para revisar qualquer frase.</p>'
        }
        ${
          base.length > shown.length
            ? `<button class="text-link finish-review-more" type="button" data-action="finish-more">mostrar mais ${
                Math.min(limit, base.length - shown.length)
              }</button>`
            : ''
        }
      </section>`
    : '';
  const saved = Boolean(ctx.savedVideo);
  const compare = ctx.finishCompare || null;
  const partial = Boolean(ctx.attemptPartial || summary.finishedEarly);
  const partialKind = ctx.attemptPartial ? 'treino parcial' : 'sessão parcial';
  const partialTitle = ctx.attemptPartial
    ? 'Você praticou a partir de um trecho.'
    : 'Você finalizou antes do fim do vídeo.';
  const pct = (value) => (value == null ? '—' : `${Math.round(value)}%`);
  const compareCopy =
    partial && saved
      ? `<span class="mono-label">${partialKind}</span>
         <strong>${partialTitle}</strong>
         <p>${
           ctx.savedBest == null
             ? 'O recorde será definido quando você concluir o vídeo inteiro.'
             : `O recorde do vídeo inteiro continua ${pct(ctx.savedBest)}.`
         }</p>`
      : !saved
        ? `<span class="mono-label">guarde este vídeo</span>
           <strong>Salve para tentar de novo e bater o recorde.</strong>
           <p>O progresso por frase ou trecho fica salvo neste navegador.</p>`
        : compare
          ? `<span class="mono-label">vídeo salvo · ${compare.attempts} ${
              compare.attempts === 1 ? 'tentativa' : 'tentativas'
            }</span>
             <strong>${
               compare.previousBest
                 ? `Recorde ${pct(compare.previousBest.average)} · esta tentativa ${pct(
                     compare.current?.average,
                   )}`
                 : `Primeiro recorde: ${pct(compare.best?.average)}`
             }</strong>
             ${
               compare.delta != null
                 ? `<span class="finish-compare-delta ${
                     compare.delta > 0 ? 'is-up' : compare.delta < 0 ? 'is-down' : ''
                   }">${compare.delta > 0 ? '+' : ''}${Math.round(compare.delta * 10) / 10} pontos</span>`
                 : ''
             }
             ${compare.isRecord && compare.previousBest ? '<span class="finish-record">novo recorde</span>' : ''}`
          : `<span class="mono-label">vídeo salvo</span><strong>Progresso salvo neste navegador.</strong>`;
  const saveBox = `<div class="finish-save ${saved ? 'is-saved' : ''}">
      <div class="finish-save-copy">${compareCopy}</div>
      <div class="finish-save-actions">
        ${
          saved
            ? ''
            : '<button class="btn btn-secondary" type="button" data-action="save-video">Salvar vídeo</button>'
        }
        <button class="btn btn-primary" type="button" data-action="retry-video">Tentar de novo</button>
      </div>
    </div>`;
  const optionDecks = decks.length
    ? decks
        .map(
          (deck) =>
            `<option value="${escapeHtml(deck.id)}" ${
              deck.id === ctx.selectedDeckId ? 'selected' : ''
            }>${escapeHtml(deck.name)}</option>`,
        )
        .join('')
    : '<option value="">Meu baralho</option>';
  const deckBox = ctx.finishDeckDone
    ? `<div class="finish-deck is-done">
        <strong>${ctx.finishDeckName ? 'Palavras adicionadas ao Anki.' : 'Palavras não adicionadas.'}</strong>
        <p>${ctx.finishDeckName ? `Baralho: ${escapeHtml(ctx.finishDeckName)}.` : 'Você pode adicioná-las em outro exercício.'}</p>
        ${ctx.finishDeckName ? '<button class="text-link" type="button" data-action="finish-open-anki">abrir Anki</button>' : ''}
      </div>`
    : pending.length
      ? `<div class="finish-deck">
          <div class="finish-deck-head">
            <strong>Adicionar ${pending.length} palavra${pending.length === 1 ? '' : 's'} ao Anki?</strong>
            <span>As palavras ficam no baralho escolhido para revisão espaçada.</span>
          </div>
          <div class="finish-word-chips">${pending
            .slice(0, 14)
            .map((item) => `<span>${escapeHtml(item.word)}</span>`)
            .join('')}${pending.length > 14 ? `<span>+${pending.length - 14}</span>` : ''}</div>
          <div class="finish-deck-row">
            <select id="finish-deck" aria-label="Baralho para adicionar as palavras">${optionDecks}</select>
            <input id="finish-deck-name" type="text" placeholder="ou nome de um novo baralho" aria-label="Nome do novo baralho" />
            <button class="btn btn-primary" type="button" data-action="finish-add-deck">Adicionar</button>
            <button class="text-link" type="button" data-action="finish-skip-deck">Agora não</button>
          </div>
        </div>`
      : `<div class="finish-deck is-done"><strong>Nenhuma palavra nova para revisar.</strong><p>Bom trabalho — o histórico continua disponível.</p></div>`;

  return `
    <div class="exercise is-done finish-panel">
      <div class="finish-hero">
        <div>
          <span class="tag tag-yellow">${escapeHtml(summary.mode || 'Sessão')}</span>
          <h2 class="exercise-title">Exercício concluído.</h2>
          <p class="exercise-sub">${
            summary.finishedEarly
              ? 'Você finalizou antes do fim do vídeo.'
              : 'Você chegou ao fim do vídeo.'
          } O resumo fica neste navegador.</p>
        </div>
        <div class="finish-score"><strong>${accuracy}</strong><small>precisão</small></div>
      </div>

      <div class="finish-stats">
        <div><span>tempo</span><strong>${formatDuration(summary.seconds || 0)}</strong></div>
        <div><span>trechos</span><strong>${summary.segments || 0}</strong></div>
        <div><span>palavras</span><strong>${summary.correct || 0}/${summary.words || 0}</strong></div>
        <div><span>tentativas</span><strong>${summary.attempts || 0}</strong></div>
      </div>

      ${best || worst ? `<div class="finish-highlights">${best}${worst}</div>` : ''}
      ${saveBox}

      <div class="finish-actions">
        <button class="btn btn-secondary" type="button" data-action="exit">Novo vídeo</button>
        <button class="text-link" type="button" data-action="anki">Abrir Anki</button>
        <button class="text-link" type="button" data-action="progress">Ver progresso</button>
        <button class="text-link" type="button" data-action="discover">Ver recomendações</button>
        <button class="text-link" type="button" data-action="export">Exportar sessão</button>
      </div>
      ${reviewSection}
      ${contribution}
      ${deckBox}
    </div>`;
}

export function renderLineReviewPanel(ctx) {
  const line = ctx.lineReview || {};
  const accuracy = line.accuracy;
  const tone = accuracy == null ? 'is-empty' : scoreTone(accuracy);
  const isShadowing = ctx.mode === 'shadowing';
  const isCloze = ctx.mode === 'cloze';
  const answerLabel = isShadowing ? 'você falou' : isCloze ? 'sua resposta' : 'você escreveu';
  return `
    <div class="exercise line-review-panel">
      <button class="text-link line-review-back" type="button" data-action="line-review-close">${ctx.clipReview ? '← voltar ao início' : '← voltar ao resumo'}</button>
      <div class="line-review-head">
        <span class="tag tag-ink">${formatPrecise(line.startMs)} → ${formatPrecise(line.endMs)}</span>
        <span class="mono-label">${isShadowing ? 'revise a frase' : 'revise o trecho'}</span>
      </div>
      <blockquote class="line-review-text" lang="en">${escapeHtml(line.text || '')}</blockquote>
      <div class="line-review-meta">
        <span class="line-review-score ${tone}">${
          accuracy == null ? 'não praticado' : `${Math.round(accuracy)}% de precisão`
        }</span>
        ${
          line.answer
            ? `<span class="line-review-answer">${answerLabel} “${escapeHtml(line.answer)}”</span>`
            : ''
        }
      </div>
      <div class="line-review-actions">
        <button class="btn btn-primary" type="button" data-action="line-review-play">Ouvir ${
          isShadowing ? 'a linha' : 'o trecho'
        }</button>
        <button class="btn btn-secondary" type="button" data-action="line-review-slow">Ouvir devagar</button>
        ${
          isShadowing
            ? '<button class="text-link" type="button" data-action="line-review-practice">Praticar a partir daqui</button>'
            : '<button class="text-link" type="button" data-action="line-review-redo">Refazer este trecho</button>'
        }
      </div>
      <p class="hint line-review-hint">${
        isShadowing
          ? 'O vídeo toca só este trecho. “Praticar a partir daqui” religa o microfone e segue do ponto.'
          : `O vídeo toca só este trecho. “Refazer” reabre ${
              isCloze ? 'as lacunas' : 'o campo de resposta'
            } e recalcula sua nota.`
      }</p>
    </div>`;
}

export function renderSavedClips(items) {
  if (!items?.length) return '';
  const modeNames = {
    dictation: 'Ditado',
    cloze: 'Lacunas',
    shadowing: 'Shadowing',
    roleplay: 'Roleplay',
  };
  return items
    .map((clip) => {
      const modeName = modeNames[clip.mode] || '';
      const accuracy = clip.accuracy;
      const tone = accuracy == null ? 'is-empty' : scoreTone(accuracy);
      return `<article class="clip-card">
        <div class="clip-card-head">
          <span class="mono-label">${formatPrecise(clip.startMs)} · ${modeName}</span>
          <span class="clip-score ${tone}">${
            accuracy == null ? '—' : `${Math.round(accuracy)}%`
          }</span>
        </div>
        <p class="clip-card-text" lang="en">${escapeHtml(clip.text || '')}</p>
        <p class="clip-card-video">${escapeHtml(clip.title || clip.videoId)}</p>
        <div class="saved-actions">
          <button class="btn btn-primary" type="button" data-action="clip-open" data-clip="${escapeHtml(
            clip.id,
          )}">Revisar</button>
          <button class="text-link" type="button" data-action="clip-remove" data-clip="${escapeHtml(
            clip.id,
          )}">Remover</button>
        </div>
      </article>`;
    })
    .join('');
}

function renderVoiceTry(ctx) {
  const voice = ctx.voiceTry || {};
  const result = voice.result || null;
  const accuracy = result?.accuracy;
  const tone = accuracy == null ? '' : scoreTone(accuracy);
  const active = Boolean(voice.active);
  const open = Boolean(voice.open);
  const delaySeconds = Number(voice.delayMs ?? 800) / 1000;
  const delays = [0, 0.5, 0.8, 1.2, 1.8, 2.5];
  const delayLabel = (value) => (value === 0 ? '0 s' : `${String(value).replace('.', ',')} s`);
  return `<div class="voice-try ${open ? 'is-open' : ''}" id="voice-try">
    <button class="voice-try-toggle" type="button" data-action="voice-toggle" aria-expanded="${open}" aria-controls="voice-try-body">
      <span class="mono-label">tentar falando</span>
      <span class="voice-try-toggle-note">opcional · correção ao vivo</span>
      <span class="voice-try-chevron" aria-hidden="true">⌄</span>
    </button>
    <div class="voice-try-body" id="voice-try-body">
      <div class="voice-try-head">
        <span class="mono-label">reconhecimento</span>
        <div class="voice-try-tools">
          <div class="voice-try-modes" role="group" aria-label="Reproduzir o vídeo durante a fala">
            <button class="voice-try-mode ${voice.withVideo !== false ? 'is-active' : ''}" type="button" data-action="voice-mode" data-video="1" aria-pressed="${
              voice.withVideo !== false
            }">com vídeo</button>
            <button class="voice-try-mode ${voice.withVideo === false ? 'is-active' : ''}" type="button" data-action="voice-mode" data-video="0" aria-pressed="${
              voice.withVideo === false
            }">sem vídeo</button>
          </div>
          <label class="mini-select">atraso
            <select id="voice-delay" aria-label="Atraso da fala">
              ${delays
                .map(
                  (value) =>
                    `<option value="${value}" ${
                      Math.abs(delaySeconds - value) < 0.01 ? 'selected' : ''
                    }>${delayLabel(value)}</option>`,
                )
                .join('')}
            </select>
          </label>
        </div>
      </div>
      <div class="voice-try-row">
        <button class="btn btn-secondary voice-try-start" type="button" data-action="voice-start" ${
          voice.listening ? 'disabled aria-disabled="true"' : ''
        }>${icon('mic')} ${active ? 'Falar de novo' : 'Falar'}</button>
        <button class="text-link" type="button" data-action="voice-stop" ${
          voice.listening ? '' : 'hidden'
        }>parar</button>
        <span class="voice-try-score ${tone}" id="voice-try-score" aria-live="polite">${
          accuracy == null ? '-' : `${Math.round(accuracy)}%`
        }</span>
        <span class="voice-try-text" id="voice-try-text" aria-live="polite">${
          voice.text
            ? escapeHtml(voice.text)
            : 'Fale a frase e veja a correção em tempo real.'
        }</span>
      </div>
      <p class="voice-try-hint">Com vídeo, a linha acima acende palavra por palavra com o atraso escolhido — o mesmo ajuste do shadowing.</p>
    </div>
  </div>`;
}

export function renderSavedVideos(items) {
  if (!items?.length) return '';
  const modeNames = {
    dictation: 'Ditado',
    cloze: 'Lacunas',
    shadowing: 'Shadowing',
    roleplay: 'Roleplay',
  };
  return items
    .map((item) => {
      const best = item.best?.average;
      const last = item.last?.average;
      const attempts = item.attempts?.length || 0;
      const lineCount = item.lineCount || 0;
      const modeName = modeNames[item.settings?.mode] || '';
      const meta = [
        modeName,
        last != null ? `última ${Math.round(last)}%` : 'sem tentativa completa',
        lineCount ? `${lineCount} ${lineCount === 1 ? 'trecho' : 'trechos'}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      const attemptLabel = attempts
        ? `${attempts} ${attempts === 1 ? 'tentativa' : 'tentativas'}`
        : 'sem recorde';
      return `<article class="saved-card">
        <div class="saved-card-head">
          <span class="mono-label">${attemptLabel}</span>
          <span class="saved-best ${best != null && best >= 85 ? 'is-good' : ''}">${
            best != null ? `${Math.round(best)}%` : '—'
          }</span>
        </div>
        <strong>${escapeHtml(item.title || item.videoId)}</strong>
        <p>${escapeHtml(meta)}</p>
        <div class="saved-actions">
          <button class="btn btn-primary" type="button" data-action="saved-start" data-video="${escapeHtml(
            item.videoId,
          )}">Praticar</button>
          <button class="text-link" type="button" data-action="saved-remove" data-video="${escapeHtml(
            item.videoId,
          )}">Remover</button>
        </div>
      </article>`;
    })
    .join('');
}

export function renderPanel(ctx) {
  const {
    phase,
    mode,
    segmentIndex,
    startMs,
    cutMs,
    reference,
    result,
    intervalSec,
    attempts,
    ended,
    error,
  } = ctx;

  if (phase === 'error') {
    return `
      <div class="exercise is-error">
        ${exerciseHead({
          title: escapeHtml(error?.title || 'Algo saiu do trilho'),
          sub: 'O player ou o vídeo não responderam.',
        })}
        <div class="exercise-body center">
          <p class="panel-copy">${escapeHtml(error?.message || 'Tente novamente ou escolha outro vídeo.')}</p>
          <div class="exercise-actions">
            <button class="btn btn-primary" type="button" data-action="back-setup">Escolher vídeo</button>
            ${error?.retry ? '<button class="btn btn-secondary" type="button" data-action="retry-load">Tentar de novo</button>' : ''}
            ${error?.url ? `<a class="btn btn-secondary" href="${escapeHtml(error.url)}" target="_blank" rel="noreferrer noopener">Abrir no YouTube</a>` : ''}
          </div>
        </div>
      </div>`;
  }

  if (phase === 'done') {
    if (ctx.lineReview?.active) return renderLineReviewPanel(ctx);
    return renderFinishPanel(ctx);
  }

  if (mode === 'roleplay') {
    if (phase === 'idle') return renderRoleplayIdle(ctx);
    if (phase === 'playing') return renderRoleplayPlaying(ctx);
    if (phase === 'paused') return renderRoleplayPaused(ctx);
    if (phase === 'roleplay-ask') return renderRoleplayAsk(ctx);
    if (phase === 'roleplay-review') return renderRoleplayReview(ctx);
  }

  if (phase === 'idle') {
    return `
      <div class="exercise is-idle">
        ${exerciseHead({
          title: `Trecho ${segmentIndex + 1} começa em ${formatPrecise(startMs)}`,
          sub: mode === 'shadowing' ? 'O microfone liga ao começar; o texto acompanha a fala.' : mode === 'cloze' ? 'Complete as lacunas da linha enquanto ouve.' : 'O campo de escrita já fica aberto enquanto o áudio toca.',
        })}
        <div class="exercise-body center">
          <p class="panel-copy">
            A cada <strong>${intervalSec} s</strong> o vídeo pausa.
            ${
              mode === 'shadowing'
                ? 'Fale junto com o vídeo; o microfone liga sozinho e a correção acompanha a linha.'
                : mode === 'cloze'
                  ? 'A linha aparece com lacunas; escreva a versão completa.'
                  : 'Você pode digitar enquanto ouve; a correção libera na pausa.'
            }
          </p>
          <div class="exercise-actions">
            <button class="btn btn-primary" type="button" data-action="start">${icon('play')} Iniciar sessão</button>
          </div>
        </div>
      </div>`;
  }

  if (phase === 'answering') {
    return renderDictationPanel(ctx, true);
  }

  if (phase === 'playing' && ['dictation', 'cloze'].includes(mode)) {
    return renderDictationPanel(ctx, false);
  }

  if (phase === 'playing') {
    return `
      <div class="exercise is-playing">
        ${exerciseHead({
          title: `Pausa em <span id="countdown">${formatDuration(intervalSec)}</span>`,
          sub: 'Acompanhe o áudio. A pausa é automática.',
        })}
        <div class="exercise-body">
          <p class="panel-copy">Quando o vídeo pausar, use o loop e grave sua voz se quiser comparar.</p>
          <div class="exercise-actions">
            <button class="btn btn-secondary" type="button" data-action="pause-now">${icon('pause')} Pausar agora</button>
          </div>
        </div>
      </div>`;
  }

  if (phase === 'paused') {
    const reason = ctx.pausedReason || 'manual';
    const copy = {
      start: {
        label: 'pronto',
        title: 'Pronto para começar',
        text: 'Ajuste volume, velocidade e microfone. O trecho começa quando você quiser.',
      },
      restore: {
        label: 'sessão salva',
        title: 'Continue de onde parou',
        text: 'O player está posicionado no início do próximo trecho. Retome quando quiser.',
      },
      hidden: {
        label: 'sessão pausada',
        title: 'Você saiu da aba',
        text: 'Pausei antes do corte para você não perder o trecho. Retome para ouvir do início.',
      },
      autoplay: {
        label: 'pronto',
        title: 'Um toque para começar',
        text: 'O navegador pediu uma interação para liberar o áudio. Clique em retomar.',
      },
      manual: {
        label: 'sessão pausada',
        title: 'Retome quando quiser',
        text: 'O trecho atual recomeça do início, com a mesma referência de corte.',
      },
    }[reason] || {
      label: 'sessão pausada',
      title: 'Retome quando quiser',
      text: 'O trecho atual recomeça do início.',
    };
    return `
      <div class="exercise is-paused">
        ${exerciseHead({
          title: copy.title,
          sub: `${formatPrecise(startMs)} → ${formatPrecise(cutMs)}`,
        })}
        <div class="exercise-body center">
          <div class="pause-marker"><span>Próximo trecho</span><strong>${formatPrecise(startMs)}</strong></div>
          <p class="panel-copy">${copy.text}</p>
          <div class="exercise-actions">
            <button class="btn btn-primary" type="button" data-action="resume-segment">${icon('play')} ${
              reason === 'start' ? 'Começar trecho' : 'Retomar trecho'
            }</button>
            <button class="text-link" type="button" data-action="skip">Pular trecho</button>
          </div>
        </div>
      </div>`;
  }

  if (phase === 'reviewing' && result) {
    const tone = scoreTone(result.accuracy);
    const errorChips = [
      result.substitutions
        ? `<span class="stat-chip is-orange">${result.substitutions} ${
            result.cloze ? 'errada' : 'trocada'
          }${result.substitutions === 1 ? '' : 's'}</span>`
        : '',
      result.missing ? `<span class="stat-chip is-orange">${result.missing} faltando</span>` : '',
      result.extras ? `<span class="stat-chip is-sky">${result.extras} extra${result.extras === 1 ? '' : 's'}</span>` : '',
    ]
      .filter(Boolean)
      .join('');
    return `
      <div class="exercise is-reviewing">
        <div class="review-head">
          <div>
            <h2 class="exercise-title">${scoreHeading(result)}</h2>
          </div>
          <div class="score-bubble tone-${tone}" aria-label="Nota ${Math.round(result.accuracy)} por cento">
            <div class="score-value">${Math.round(result.accuracy)}<small>%</small></div>
          </div>
        </div>
        <p class="score-copy"><strong>${result.correct} de ${result.total} ${
          result.cloze
            ? result.total === 1
              ? 'lacuna'
              : 'lacunas'
            : result.total === 1
              ? 'palavra'
              : 'palavras'
        }</strong> ${scoreMessage(result)}</p>
        ${errorChips ? `<p class="stats-line">${errorChips}</p>` : ''}
        ${renderDiffBlocks(result, { queued: ctx.pendingKeys, words: reference?.words })}
        <p class="timecode-line">corte real · ${formatPrecise(startMs)} → ${formatPrecise(cutMs)} · ${formatDuration(
          (cutMs - startMs) / 1000,
        )}</p>
        <div class="exercise-actions">
          <button class="btn btn-primary" type="button" data-action="${ended ? 'finish' : 'next'}">
            ${ended ? 'Concluir' : 'Próximo trecho'} ${icon('arrow')}
          </button>
          <button class="btn btn-secondary" type="button" data-action="retry">Tentar de novo</button>
          <button class="text-link" type="button" data-action="replay">${icon('repeat')} Ouvir</button>
          <button class="text-link" type="button" data-action="replay-slow">Ouvir devagar</button>
          <button class="text-link" type="button" data-action="save-clip">${
            ctx.clipSaved ? 'trecho salvo' : 'salvar trecho'
          }</button>
        </div>
        ${renderVoiceTry(ctx)}
      </div>`;
  }

  if (phase === 'shadowing') {
    return renderShadowing(ctx);
  }

  return '<div class="exercise is-playing"><p class="panel-copy">Carregando…</p></div>';
}

export function renderContributionGrid(series = [], { streak = 0, label = 'últimos 84 dias' } = {}) {
  const days = Array.isArray(series) ? series : [];
  const cells = days
    .map((day) => {
      const minutes = Math.round((day.seconds || 0) / 60);
      const reviews = day.reviews || 0;
      const activity = (day.seconds || 0) + reviews * 30;
      const level = !activity
        ? 0
        : activity < 120
          ? 1
          : activity < 300
            ? 2
            : activity < 600
              ? 3
              : 4;
      return `<span class="contribution-cell level-${level}" title="${escapeHtml(
        day.key || '',
      )}: ${minutes} min${reviews ? ` · ${reviews} revisões` : ''}" aria-label="${escapeHtml(
        day.key || '',
      )}: ${minutes} minutos${reviews ? `, ${reviews} revisões` : ''}"></span>`;
    })
    .join('');
  return `<div class="contribution">
    <div class="contribution-head">
      <span>${escapeHtml(label)}</span>
      <span><b>${streak}</b> dia${streak === 1 ? '' : 's'} seguido${streak === 1 ? '' : 's'}</span>
    </div>
    <div class="contribution-grid" role="img" aria-label="Atividade dos ${escapeHtml(
      label,
    )}">${cells}</div>
    <div class="contribution-legend"><span>menos</span>${[0, 1, 2, 3, 4]
      .map((level) => `<i class="contribution-cell level-${level}"></i>`)
      .join('')}<span>mais</span></div>
  </div>`;
}

export function renderHistory(history) {
  if (!history.length) {
    return '';
  }
  return history
    .map((item) => {
      const result = item.result;
      const accuracy = result ? result.accuracy : 0;
      const tone = scoreTone(accuracy);
      return `
        <details class="history-item">
          <summary>
            <span class="history-index">#${String(item.index + 1).padStart(2, '0')}</span>
            <span class="history-times">${formatPrecise(item.startMs)}–${formatPrecise(item.endMs)}</span>
            <span class="history-excerpt" lang="en">${escapeHtml(item.refText || item.answer || '—')}</span>
            <span class="history-score ${tone === 'ok' ? '' : tone}">${result ? formatPercent(accuracy) : '—'}</span>
          </summary>
          <div class="history-detail">
            ${
              result
                ? renderDiffBlocks(result, { showCopy: false })
                : `<p class="diff-text">${escapeHtml(item.answer || '')}</p>`
            }
            <p class="timecode-line">${
              item.attempts ? `${item.attempts} tentativa${item.attempts === 1 ? '' : 's'} · ` : ''
            }corte ${formatPrecise(item.startMs)} → ${formatPrecise(item.endMs)}</p>
          </div>
        </details>`;
    })
    .join('');
}


export function renderDiscover(ctx = {}) {
  const profile = ctx.profile || {};
  const recommendations = ctx.recommendations || {};
  const items = Array.isArray(recommendations.items) ? recommendations.items : [];
  const status = ctx.status || 'idle';
  const hasData = Boolean(profile.hasData);

  const profileBlock = hasData
    ? `<section class="discover-profile" aria-label="Seu perfil de dificuldades">
        <div class="discover-profile-head">
          <span class="mono-label">seu perfil</span>
          <button class="text-link" type="button" data-action="discover-clear">limpar perfil</button>
        </div>
        ${
          profile.words?.length
            ? `<p class="discover-label">palavras que você errou</p>
              <div class="discover-words">${profile.words
                .map(
                  (item) =>
                    `<button class="discover-word" type="button" data-speak="${escapeHtml(
                      item.word,
                    )}" title="Ouvir palavra">${escapeHtml(item.word)}<small>${
                      item.misses
                    }x</small></button>`,
                )
                .join('')}</div>`
            : ''
        }
        ${
          profile.focus?.length
            ? `<p class="discover-label">focos de erro</p>
              <div class="discover-focus">${profile.focus
                .map(
                  (item) =>
                    `<span class="discover-chip">${escapeHtml(item.label)} <b>${
                      item.count
                    }</b></span>`,
                )
                .join('')}</div>`
            : ''
        }
        <div class="discover-stats">
          <div><span>trechos fracos</span><b>${profile.segments?.low || 0}/${
            profile.segments?.total || 0
          }</b></div>
          <div><span>última nota</span><b>${
            profile.segments?.lastAccuracy == null
              ? '—'
              : `${profile.segments.lastAccuracy}%`
          }</b></div>
          <div><span>roleplay</span><b>${profile.roleplay?.turns || 0}</b></div>
        </div>
      </section>`
    : `<section class="discover-empty">
        <span class="mono-label">perfil vazio</span>
        <strong>Ainda não há dificuldades registradas.</strong>
        <p>Faça um trecho de ditado, lacunas ou roleplay. Os erros aparecem aqui e viram sugestões de conteúdo.</p>
        <button class="btn btn-secondary" type="button" data-action="back-home">Voltar para a home</button>
      </section>`;

  let suggestions = '';
  if (!hasData) {
    suggestions = '';
  } else if (status === 'loading') {
    suggestions = `<section class="discover-suggestions">
      <div class="discover-suggestions-head">
        <span class="mono-label">sugestões</span>
      </div>
      <div class="discover-loading" role="status" aria-live="polite">
        <p>Montando sugestões com o seu perfil…</p>
        <div class="discover-skeleton" aria-hidden="true">
          <span></span><span></span><span></span><span></span>
        </div>
        <span class="loading-line" aria-hidden="true"></span>
      </div>
    </section>`;
  } else if (status === 'error' && !items.length) {
    suggestions = `<section class="discover-suggestions">
      <div class="discover-suggestions-head">
        <span class="mono-label">sugestões</span>
        <button class="text-link" type="button" data-action="discover-refresh">tentar de novo</button>
      </div>
      <div class="discover-error">
        <p>${escapeHtml(ctx.error || 'Não consegui montar as sugestões agora.')}</p>
      </div>
    </section>`;
  } else if (items.length) {
    const isFallback = status === 'fallback' || recommendations.source === 'local';
    suggestions = `<section class="discover-suggestions" aria-label="Sugestões de conteúdo">
      <div class="discover-suggestions-head">
        <span class="mono-label">sugestões</span>
        <button class="text-link" type="button" data-action="discover-refresh">gerar de novo</button>
      </div>
      ${
        recommendations.summary
          ? `<p class="discover-summary">${escapeHtml(recommendations.summary)}</p>`
          : ''
      }
      ${
        isFallback
          ? `<p class="discover-note">Sugestões montadas localmente${
              ctx.aiEnabled ? ' porque a IA não respondeu' : ' (IA desligada)'
            }.</p>`
          : ''
      }
      <div class="discover-grid">${items
        .map(
          (item) => `<a class="discover-item" href="${escapeHtml(
            item.url || '#',
          )}" target="_blank" rel="noreferrer noopener">
            <span class="discover-kind is-${item.kind}">${
              item.kind === 'video' ? 'vídeo' : 'artigo'
            }</span>
            <strong>${escapeHtml(item.title)}</strong>
            <small>${escapeHtml(item.source || (item.kind === 'video' ? 'YouTube' : 'busca'))}${item.resolved ? '' : ' · busca'}</small>
            <p>${escapeHtml(item.reason || '')}</p>
            <span class="discover-open">abrir ${icon('arrow')}</span>
          </a>`,
        )
        .join('')}</div>
      <p class="discover-privacy">Só o resumo agregado do seu perfil é enviado para a IA; nenhuma frase sua sai do navegador.</p>
    </section>`;
  } else {
    suggestions = `<section class="discover-suggestions">
      <div class="discover-suggestions-head">
        <span class="mono-label">sugestões</span>
      </div>
      <div class="discover-empty-inline">
        <p>Gere sugestões a partir do seu perfil.</p>
        <button class="btn btn-secondary" type="button" data-action="discover-refresh">Gerar sugestões</button>
      </div>
    </section>`;
  }

  return `<div class="discover">
    ${profileBlock}
    ${suggestions}
  </div>`;
}

/* POV stories ------------------------------------------------------------ */

export function renderPovLibrary(ctx = {}) {
  const stories = Array.isArray(ctx.stories) ? ctx.stories : [];
  const doneById = ctx.doneById || {};
  const totalVersions = Number(ctx.totalVersions) || 3;
  const summary = ctx.summary || { done: 0, total: stories.length * totalVersions };
  const cards = stories
    .map((story) => {
      const done = Math.min(totalVersions, Math.max(0, Number(doneById[story.id]) || 0));
      const pct = totalVersions ? Math.round((done / totalVersions) * 100) : 0;
      const completed = done >= totalVersions;
      return `<button class="pov-card${completed ? ' is-complete' : ''}" type="button"
        data-action="pov-open" data-story="${escapeHtml(story.id)}"
        aria-label="${escapeHtml(story.title)} — ${done} de ${totalVersions} versões">
        <span class="pov-card-top">
          <span class="tag tag-${story.level === 'A1' ? 'yellow' : story.level === 'A2' ? 'blue' : 'orange'}">${escapeHtml(story.level)} · ${escapeHtml(story.levelLabel)}</span>
          <span class="pov-card-count">${done}/${totalVersions}</span>
        </span>
        <strong>${escapeHtml(story.title)}</strong>
        <small>${escapeHtml(story.blurb)}</small>
        <span class="pov-card-foot">
          <span class="pov-card-meta">${story.minutes} min · ${story.focus ? escapeHtml(story.focus) : 'POV'}</span>
          <span class="pov-card-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
        </span>
      </button>`;
    })
    .join('');

  return `<div class="pov">
    <section class="pov-intro">
      <div class="pov-intro-copy">
        <span class="mono-label">método A.J. Hoge</span>
        <h2>A mesma história, três pontos de vista</h2>
        <p>
          Ouça a história no presente. Depois, ouça exatamente a mesma situação no passado
          e no futuro. Por fim, responda às perguntas em voz alta antes de ouvir a resposta.
          A repetição com pequenas mudanças ensina a gramática sem decorar regras.
        </p>
      </div>
      <ol class="pov-steps">
        <li><b>1</b><span>Ouça a história devagar, sem ler.</span></li>
        <li><b>2</b><span>Repita no passado e no futuro.</span></li>
        <li><b>3</b><span>Responda às mini-story questions.</span></li>
      </ol>
      <p class="pov-intro-note">${summary.done} de ${summary.total} versões concluídas · áudio gerado no seu computador</p>
    </section>
    <div class="pov-grid">${cards}</div>
  </div>`;
}

export function renderPovStory(ctx = {}) {
  const story = ctx.story;
  if (!story) return '';
  const versions = Array.isArray(ctx.versions) ? ctx.versions : [];
  const versionKey = ctx.versionKey || versions[0]?.key || 'present';
  const showText = ctx.showText !== false;
  const playing = Boolean(ctx.playing);
  const doneVersions = ctx.doneVersions || {};
  const sentences = Array.isArray(ctx.sentences) ? ctx.sentences : [];
  const questionsDone = Number(ctx.questionsDone) || 0;
  const totalQuestions = ctx.totalQuestions || 0;
  const rewriteTarget = ctx.rewriteTarget || { label: 'Passado', key: 'past' };
  const rewriteBest = Number(ctx.rewriteBest) || 0;
  const currentMeta = versions.find((version) => version.key === versionKey) || {
    label: '',
    hint: '',
  };

  const tabs = versions
    .map((version) => {
      const done = Boolean(doneVersions[version.key]);
      const active = version.key === versionKey;
      return `<button class="pov-tab${active ? ' is-active' : ''}${done ? ' is-done' : ''}"
        type="button" role="tab" aria-selected="${active ? 'true' : 'false'}"
        data-action="pov-version" data-version="${escapeHtml(version.key)}">
        <span>${escapeHtml(version.label)}</span>
        <small>${done ? 'concluído' : escapeHtml(version.hint)}</small>
      </button>`;
    })
    .join('');

  const textBlock = showText
    ? `<div class="pov-text" aria-live="polite">${sentences
        .map(
          (sentence) =>
            `<button class="pov-sentence" type="button" data-action="pov-say" data-text="${escapeHtml(
              sentence,
            )}" title="Ouvir esta frase">${escapeHtml(sentence)}</button>`,
        )
        .join('')}</div>`
    : `<div class="pov-text is-hidden"><p>Texto oculto para treinar a escuta. Toque em “mostrar texto” quando quiser conferir.</p></div>`;

  return `<div class="pov pov-story">
    <header class="pov-story-head">
      <div class="pov-story-title">
        <span class="tag tag-${story.level === 'A1' ? 'yellow' : story.level === 'A2' ? 'blue' : 'orange'}">${escapeHtml(story.level)} · ${escapeHtml(story.levelLabel)}</span>
        <h2>${escapeHtml(story.title)}</h2>
        <p>${escapeHtml(story.blurb)}</p>
      </div>
      <div class="pov-story-meta">
        <span><b>${story.minutes}</b> min</span>
        <span>${story.focus ? escapeHtml(story.focus) : 'point of view'}</span>
      </div>
    </header>

    <div class="pov-tabs" role="tablist" aria-label="Ponto de vista">${tabs}</div>

    <section class="pov-reader" aria-label="História em ${escapeHtml(currentMeta.label)}">
      <div class="pov-reader-head">
        <div>
          <span class="mono-label">${escapeHtml(currentMeta.label)}</span>
          <strong>${escapeHtml(currentMeta.hint)}</strong>
        </div>
        <div class="pov-reader-actions">
          <button class="btn btn-primary" type="button" data-action="pov-play" ${playing ? 'disabled' : ''}>
            ${playing ? 'Tocando…' : 'Ouvir esta versão'}
          </button>
          <button class="btn btn-secondary" type="button" data-action="pov-stop" ${playing ? '' : 'disabled'}>Parar</button>
          <button class="text-link" type="button" data-action="pov-toggle-text">${showText ? 'Ocultar texto' : 'Mostrar texto'}</button>
        </div>
      </div>
      ${textBlock}
      <p class="pov-reader-note">Toque em uma frase para ouvi-la de novo. O texto fica no presente, no passado e no futuro — repita sem pressa.</p>
    </section>

    <section class="pov-mini pov-rewrite-cta" aria-label="Reescrever a história">
      <div class="pov-mini-copy">
        <span class="mono-label">reescrever</span>
        <strong>Conte a mesma história no ${escapeHtml(rewriteTarget.label.toLowerCase())}.</strong>
        <p>
          Ouça a versão no ${escapeHtml(currentMeta.label.toLowerCase())} e escreva a mesma história
          no ${escapeHtml(rewriteTarget.label.toLowerCase())}, de memória. Depois o app compara sua
          reescrita com a versão modelo — é assim que a mudança de tempo verbal fixa.
          ${rewriteBest ? `Melhor nota até agora: <b>${rewriteBest}%</b>.` : ''}
        </p>
      </div>
      <div class="pov-rewrite-actions">
        <button class="btn btn-primary" type="button" data-action="pov-start-rewrite">
          Reescrever no ${escapeHtml(rewriteTarget.label.toLowerCase())}
        </button>
        <button class="text-link" type="button" data-action="pov-start-questions">
          mini-story${totalQuestions ? ` (${totalQuestions} perguntas)` : ''}${questionsDone ? ` · ${questionsDone} já respondidas` : ''}
        </button>
      </div>
    </section>
  </div>`;
}

export function renderPovQuestion(ctx = {}) {
  const story = ctx.story;
  const question = ctx.question;
  if (!story || !question) return '';
  const index = Number(ctx.index) || 0;
  const total = Number(ctx.total) || 0;
  const phase = ctx.phase || 'idle';
  const pauseLeft = Math.max(0, Number(ctx.pauseLeft) || 0);
  const showAnswer = Boolean(ctx.showAnswer) || phase === 'answer';
  const meta = ctx.meta || { label: '', hint: '' };

  const dots = Array.from({ length: total }, (_, dot) => {
    const state = dot < index ? 'is-done' : dot === index ? 'is-current' : '';
    return `<span class="pov-dot ${state}" aria-hidden="true"></span>`;
  }).join('');

  const pauseBlock =
    phase === 'pause'
      ? `<div class="pov-pause" role="status" aria-live="polite">
          <span class="pov-pause-count" id="pov-count">${pauseLeft}</span>
          <span class="pov-pause-label">Responda em voz alta.</span>
        </div>`
      : '';

  const askingBlock =
    phase === 'asking'
      ? `<p class="pov-asking" role="status" aria-live="polite">Tocando a pergunta…</p>`
      : '';

  return `<div class="pov pov-questions">
    <header class="pov-q-head">
      <button class="icon-btn" type="button" data-action="pov-back-to-story" aria-label="Voltar à história" title="Voltar à história">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      <div>
        <span class="mono-label">${escapeHtml(story.title)} · ${escapeHtml(meta.label)}</span>
        <strong>Pergunta ${index + 1} de ${total}</strong>
      </div>
      <span class="pov-dots" aria-hidden="true">${dots}</span>
    </header>

    <section class="pov-question-card" aria-label="Mini-story question">
      <p class="pov-question">${escapeHtml(question.q)}</p>
      ${askingBlock}
      ${pauseBlock}
      ${
        showAnswer
          ? `<div class="pov-answer" aria-live="polite">
              <span class="mono-label">resposta</span>
              <p>${escapeHtml(question.a)}</p>
            </div>`
          : ''
      }
      <div class="pov-q-actions">
        <button class="btn btn-secondary" type="button" data-action="pov-question-play">Ouvir a pergunta</button>
        ${
          showAnswer
            ? `<button class="btn btn-primary" type="button" data-action="pov-next-question">${
                index + 1 >= total ? 'Concluir mini-story' : 'Próxima pergunta'
              }</button>`
            : `<button class="btn btn-primary" type="button" data-action="pov-show-answer">Mostrar resposta</button>`
        }
      </div>
      <p class="pov-q-note">Responda em voz alta antes de conferir. Se errar, ouça a pergunta e tente de novo.</p>
    </section>
  </div>`;
}

export function renderPovRewrite(ctx = {}) {
  const story = ctx.story;
  if (!story) return '';
  const sourceMeta = ctx.sourceMeta || { label: 'Presente' };
  const targetMeta = ctx.targetMeta || { label: 'Passado' };
  const sourceText = String(ctx.sourceText || '');
  const targetText = String(ctx.targetText || '');
  const answer = String(ctx.answer ?? '');
  const result = ctx.result || null;
  const showModel = Boolean(ctx.showModel);
  const playing = Boolean(ctx.playing);
  const best = Number(ctx.best) || 0;
  const score = result ? String(result.accuracy).replace('.', ',') : '';

  return `<div class="pov pov-rewrite">
    <header class="pov-q-head">
      <button class="icon-btn" type="button" data-action="pov-back-to-story" aria-label="Voltar à história" title="Voltar à história">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      <div>
        <span class="mono-label">${escapeHtml(story.title)} · ${escapeHtml(sourceMeta.label)} → ${escapeHtml(targetMeta.label)}</span>
        <strong>Reescreva a história</strong>
      </div>
      ${best ? `<span class="pov-best">melhor ${best}%</span>` : ''}
    </header>

    <section class="pov-rewrite-card" aria-label="Reescrever a história">
      <div class="pov-rewrite-source">
        <div class="pov-rewrite-source-head">
          <span class="mono-label">história base · ${escapeHtml(sourceMeta.label)}</span>
          <span class="pov-rewrite-source-actions">
            <button class="text-link" type="button" data-action="pov-play-source">ouvir a base</button>
            <button class="text-link" type="button" data-action="pov-stop" ${playing ? '' : 'disabled'}>parar</button>
          </span>
        </div>
        <p lang="en">${escapeHtml(sourceText)}</p>
      </div>

      <label class="pov-rewrite-label" for="pov-rewrite-input">Sua versão no ${escapeHtml(targetMeta.label.toLowerCase())}</label>
      <textarea
        id="pov-rewrite-input"
        class="pov-rewrite-input"
        rows="6"
        lang="en"
        spellcheck="true"
        placeholder="Escreva a mesma história no ${escapeHtml(targetMeta.label.toLowerCase())}…"
      >${escapeHtml(answer)}</textarea>
      <div class="pov-rewrite-tools">
        <button class="btn btn-primary" type="button" data-action="pov-check-rewrite">Corrigir</button>
        ${
          result
            ? ''
            : `<button class="text-link" type="button" data-action="pov-toggle-model">${
                showModel ? 'Ocultar modelo' : 'Ver modelo (revela a resposta)'
              }</button>`
        }
        <button class="text-link" type="button" data-action="pov-play-model" ${showModel || result ? '' : 'disabled'}>ouvir o modelo</button>
        <span class="pov-rewrite-hint">Mude os verbos e o tempo; mantenha o vocabulário da história.</span>
      </div>

      ${
        showModel && !result
          ? `<div class="pov-model">
              <span class="mono-label">versão modelo · ${escapeHtml(targetMeta.label)}</span>
              <p lang="en">${escapeHtml(targetText)}</p>
            </div>`
          : ''
      }

      ${
        result
          ? `<section class="pov-rewrite-result" aria-live="polite">
              <div class="pov-rewrite-score">
                <b>${score}%</b>
                <span>${result.correct} de ${result.total} palavras iguais</span>
              </div>
              <p class="pov-rewrite-counts">
                ${result.substitutions} trocadas · ${result.missing} faltando · ${result.extras} a mais
              </p>
              ${renderDiffBlocks(result, {
                showCopy: false,
                labels: { ref: 'Versão modelo', user: 'Sua reescrita' },
              })}
              <div class="pov-done-actions">
                <button class="btn btn-primary" type="button" data-action="pov-finish-rewrite">Concluir versão</button>
                <button class="btn btn-secondary" type="button" data-action="pov-retry-rewrite">Tentar de novo</button>
              </div>
            </section>`
          : ''
      }
    </section>
  </div>`;
}

export function renderPovDone(ctx = {}) {
  const story = ctx.story;
  if (!story) return '';
  const meta = ctx.meta || { label: '' };
  const targetMeta = ctx.targetMeta || null;
  const nextMeta = ctx.nextMeta || null;
  const done = Number(ctx.done) || 0;
  const total = Number(ctx.total) || 0;
  const best = Number(ctx.best) || 0;
  return `<div class="pov pov-done">
    <section class="pov-done-card">
      <span class="mono-label">${escapeHtml(story.title)} · ${escapeHtml(meta.label)}${
        targetMeta ? ` → ${escapeHtml(targetMeta.label)}` : ''
      }</span>
      <h2>Versão concluída.</h2>
      <p>
        Você ouviu a história, reescreveu no ${escapeHtml(
          targetMeta ? targetMeta.label.toLowerCase() : 'outro tempo',
        )} e comparou com a versão modelo. Repetir a mesma situação em outro tempo verbal
        é o que fixa a gramática — volte amanhã e tente de novo.
      </p>
      ${
        best
          ? `<p class="pov-done-score">Melhor nota desta reescrita: <b>${best}%</b></p>`
          : ''
      }
      <div class="pov-done-progress">
        <span class="pov-card-bar" aria-hidden="true"><i style="width:${total ? Math.round((done / total) * 100) : 0}%"></i></span>
        <small>${done} de ${total} versões desta história</small>
      </div>
      <div class="pov-done-actions">
        <button class="btn btn-primary" type="button" data-action="pov-replay-version">Ouvir esta versão de novo</button>
        ${
          nextMeta
            ? `<button class="btn btn-secondary" type="button" data-action="pov-next-version">Agora no ${escapeHtml(nextMeta.label.toLowerCase())}</button>`
            : ''
        }
        <button class="text-link" type="button" data-action="pov-back">Voltar às histórias</button>
      </div>
    </section>
  </div>`;
}
