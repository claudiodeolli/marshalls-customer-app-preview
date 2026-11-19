import assert from 'node:assert/strict';
import test from 'node:test';

import { POV_STORIES, POV_VERSION_META, splitSentences } from '../src/shared/pov.mjs';
import {
  renderPovDone,
  renderPovLibrary,
  renderPovQuestion,
  renderPovRewrite,
  renderPovStory,
} from '../public/js/ui.js';

test('renderPovLibrary escapes the story data and shows progress', () => {
  const html = renderPovLibrary({
    stories: [
      { id: 'a', title: '<b>Story</b>', level: 'A1', levelLabel: 'iniciante', minutes: 5, blurb: 'x', focus: 'y' },
      { id: 'b', title: 'Other', level: 'B1', levelLabel: 'intermediário', minutes: 8, blurb: 'z' },
    ],
    doneById: { a: 1, b: 0 },
    totalVersions: 3,
    summary: { done: 1, total: 6 },
  });
  assert.ok(html.includes('&lt;b&gt;Story&lt;/b&gt;'));
  assert.ok(!html.includes('<b>Story</b>'));
  assert.ok(html.includes('1/3'));
  assert.ok(html.includes('0/3'));
  assert.ok(html.includes('1 de 6 versões'));
  assert.equal((html.match(/data-action="pov-open"/g) || []).length, 2);
});

test('renderPovStory lists the versions, sentences and text state', () => {
  const story = POV_STORIES[0];
  const sentences = splitSentences(story.versions.present.text);
  const html = renderPovStory({
    story,
    versions: POV_VERSION_META,
    versionKey: 'present',
    showText: true,
    doneVersions: { present: true },
    sentences,
    questionsDone: 1,
    totalQuestions: 3,
  });
  assert.equal((html.match(/data-action="pov-version"/g) || []).length, 3);
  assert.equal((html.match(/class="pov-sentence"/g) || []).length, sentences.length);
  assert.ok(html.includes('Ocultar texto'));
  assert.ok(html.includes('concluído'));
  assert.ok(html.includes('1 já respondidas'));

  const hidden = renderPovStory({
    story,
    versions: POV_VERSION_META,
    versionKey: 'past',
    showText: false,
    sentences,
  });
  assert.ok(hidden.includes('Mostrar texto'));
  assert.ok(hidden.includes('is-hidden'));
  assert.ok(!hidden.includes('class="pov-sentence"'));
});

test('renderPovQuestion hides the answer until it is revealed', () => {
  const story = POV_STORIES[0];
  const question = { q: 'Is <Tico> big?', a: 'No, he is <small>.' };
  const asking = renderPovQuestion({
    story,
    meta: POV_VERSION_META[0],
    question,
    index: 0,
    total: 3,
    phase: 'asking',
  });
  assert.ok(asking.includes('Is &lt;Tico&gt; big?'));
  assert.ok(!asking.includes('pov-answer'));
  assert.ok(asking.includes('Tocando a pergunta'));

  const paused = renderPovQuestion({
    story,
    meta: POV_VERSION_META[0],
    question,
    index: 1,
    total: 3,
    phase: 'pause',
    pauseLeft: 4,
  });
  assert.ok(paused.includes('id="pov-count"'));
  assert.ok(paused.includes('>4<'));
  assert.ok(!paused.includes('pov-answer'));

  const revealed = renderPovQuestion({
    story,
    meta: POV_VERSION_META[0],
    question,
    index: 2,
    total: 3,
    phase: 'answer',
  });
  assert.ok(revealed.includes('pov-answer'));
  assert.ok(revealed.includes('No, he is &lt;small&gt;.'));
  assert.ok(revealed.includes('Concluir mini-story'));
});

test('renderPovRewrite keeps the answer, hides the model and shows the diff', () => {
  const base = {
    story: POV_STORIES[0],
    sourceMeta: POV_VERSION_META[0],
    targetMeta: POV_VERSION_META[1],
    sourceText: 'Ana <has> a dog.',
    targetText: 'Ana <had> a dog.',
    answer: 'Ana had a <dog>.',
    best: 92,
  };
  const hidden = renderPovRewrite(base);
  assert.ok(hidden.includes('pov-rewrite-card'));
  assert.ok(hidden.includes('Ana &lt;has&gt; a dog.'));
  assert.ok(hidden.includes('Ana had a &lt;dog&gt;.'));
  assert.ok(!hidden.includes('pov-model'));
  assert.ok(!hidden.includes('pov-rewrite-result'));
  assert.ok(hidden.includes('melhor 92%'));

  const revealed = renderPovRewrite({ ...base, showModel: true });
  assert.ok(revealed.includes('pov-model'));
  assert.ok(revealed.includes('Ana &lt;had&gt; a dog.'));

  const scored = renderPovRewrite({
    ...base,
    result: {
      accuracy: 88.5,
      correct: 2,
      total: 3,
      substitutions: 1,
      missing: 0,
      extras: 0,
      refText: 'Ana had a dog.',
      alignedRef: [],
      alignedUser: [],
    },
    showModel: true,
  });
  assert.ok(scored.includes('88,5%'));
  assert.ok(scored.includes('Concluir versão'));
  assert.ok(scored.includes('Tentar de novo'));
  assert.ok(scored.includes('Versão modelo'));
  assert.ok(scored.includes('Sua reescrita'));
});

test('renderPovDone shows the next version and the completed count', () => {
  const html = renderPovDone({
    story: POV_STORIES[0],
    meta: POV_VERSION_META[0],
    nextMeta: POV_VERSION_META[1],
    done: 1,
    total: 3,
  });
  assert.ok(html.includes('Versão concluída.'));
  assert.ok(html.includes('Agora no passado'));
  assert.ok(html.includes('1 de 3 versões'));
});
