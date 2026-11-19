import assert from 'node:assert/strict';
import test from 'node:test';

import {
  POV_STORIES,
  POV_VERSION_META,
  emptyPovProgress,
  getPovStory,
  markPovRewrite,
  markPovVersion,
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
} from '../src/shared/pov.mjs';

test('pov stories have unique ids and the three point-of-view versions', () => {
  const ids = POV_STORIES.map((story) => story.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(povVersionKeys(), ['present', 'past', 'future']);
  for (const story of POV_STORIES) {
    assert.ok(story.title);
    assert.ok(story.level);
    assert.ok(story.blurb);
    for (const key of povVersionKeys()) {
      const version = story.versions[key];
      assert.ok(version, `${story.id} is missing ${key}`);
      assert.ok(version.text.length > 80, `${story.id}/${key} is too short`);
      assert.ok(splitSentences(version.text).length >= 6, `${story.id}/${key} needs short sentences`);
      assert.equal(version.questions.length, 3, `${story.id}/${key} should have 3 questions`);
      for (const item of version.questions) {
        assert.ok(item.q.endsWith('?'), `${story.id}/${key} question needs a question mark`);
        assert.ok(item.a.length > 10, `${story.id}/${key} answer is too short`);
      }
    }
  }
  assert.equal(getPovStory('lost-dog')?.title, 'The Lost Dog');
  assert.equal(getPovStory('missing'), null);
});

test('povVersionMeta falls back to the present', () => {
  assert.equal(povVersionMeta('past').label, 'Passado');
  assert.equal(povVersionMeta('nope').key, 'present');
  assert.equal(POV_VERSION_META.length, 3);
});

test('splitForSpeech respects the limit and keeps the text', () => {
  const text = POV_STORIES[0].versions.present.text;
  const chunks = splitForSpeech(text, 180);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 180));
  assert.equal(chunks.join(' '), text.replace(/\s+/g, ' ').trim());
  assert.deepEqual(splitForSpeech('   '), []);
  assert.deepEqual(splitForSpeech('Hello.'), ['Hello.']);
});

test('splitForSpeech breaks a sentence that is longer than the limit', () => {
  const long = Array.from({ length: 40 }, (_, index) => `word${index}`).join(' ');
  const chunks = splitForSpeech(long, 100);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 100));
  assert.equal(chunks.join(' '), long);
});

test('splitSentences keeps punctuation and trims gaps', () => {
  assert.deepEqual(splitSentences('One. Two! Three?'), ['One.', 'Two!', 'Three?']);
  assert.deepEqual(splitSentences('  '), []);
  assert.deepEqual(splitSentences('No punctuation'), ['No punctuation']);
});

test('normalizePovProgress rejects garbage and unknown versions', () => {
  assert.deepEqual(normalizePovProgress(null), emptyPovProgress());
  assert.deepEqual(normalizePovProgress({ stories: 'nope' }), emptyPovProgress());
  const normalized = normalizePovProgress({
    stories: {
      'lost-dog': {
        versions: {
          present: { done: 1, questions: 3, at: 100 },
          past: { done: 0 },
          future: { done: 1, questions: '2', at: -5 },
          unknown: { done: 1 },
        },
        lastAt: 120,
      },
      empty: { versions: {} },
    },
  });
  assert.deepEqual(Object.keys(normalized.stories), ['lost-dog']);
  assert.deepEqual(normalized.stories['lost-dog'].versions.present, {
    done: 1,
    questions: 3,
    rewrites: {},
    at: 100,
  });
  assert.equal(normalized.stories['lost-dog'].versions.past, undefined);
  assert.equal(normalized.stories['lost-dog'].versions.future.questions, 2);
  assert.equal(normalized.stories['lost-dog'].lastAt, 120);
});

test('normalizePovProgress keeps questions-only and rewrite entries', () => {
  const normalized = normalizePovProgress({
    stories: {
      'lost-dog': {
        versions: {
          present: { done: 0, questions: 2, at: 10 },
          past: {
            done: 1,
            rewrites: { future: { attempts: 2, best: 88, at: 20 } },
            at: 30,
          },
          future: { rewrites: { present: { attempts: 0, best: 0 } } },
        },
      },
    },
  });
  assert.equal(normalized.stories['lost-dog'].versions.present.done, 0);
  assert.equal(normalized.stories['lost-dog'].versions.present.questions, 2);
  assert.equal(normalized.stories['lost-dog'].versions.past.done, 1);
  assert.deepEqual(normalized.stories['lost-dog'].versions.past.rewrites.future, {
    attempts: 2,
    best: 88,
    at: 20,
  });
  assert.equal(normalized.stories['lost-dog'].versions.future, undefined);
});

test('markPovVersion records the best questions and never downgrades', () => {
  const first = markPovVersion(emptyPovProgress(), 'lost-dog', 'present', {
    questions: 2,
    at: 1000,
  });
  assert.equal(povVersionDone(first, 'lost-dog', 'present'), true);
  assert.equal(povQuestionsDone(first, 'lost-dog', 'present'), 2);

  const better = markPovVersion(first, 'lost-dog', 'present', { questions: 3, at: 2000 });
  assert.equal(povQuestionsDone(better, 'lost-dog', 'present'), 3);
  const older = markPovVersion(better, 'lost-dog', 'present', { questions: 1, at: 500 });
  assert.equal(povQuestionsDone(older, 'lost-dog', 'present'), 3);
  assert.equal(older.stories['lost-dog'].lastAt, 2000);

  const invalid = markPovVersion(first, 'lost-dog', 'conditional');
  assert.equal(povVersionDone(invalid, 'lost-dog', 'conditional'), false);
});

test('povStoryDone and povSummary count the completed versions', () => {
  const story = POV_STORIES[0];
  let progress = emptyPovProgress();
  assert.equal(povStoryDone(story, progress), 0);
  const total = POV_STORIES.length * 3;
  assert.deepEqual(povSummary(POV_STORIES, progress), { done: 0, total });

  progress = markPovVersion(progress, 'lost-dog', 'present');
  progress = markPovVersion(progress, 'lost-dog', 'past');
  assert.equal(povStoryDone(story, progress), 2);
  assert.deepEqual(povSummary(POV_STORIES, progress), { done: 2, total });
});

test('povRewriteTarget cycles through the three points of view', () => {
  assert.equal(povRewriteTarget('present'), 'past');
  assert.equal(povRewriteTarget('past'), 'future');
  assert.equal(povRewriteTarget('future'), 'present');
  assert.equal(povRewriteTarget('nope'), 'present');
});

test('recordPovQuestions does not complete the version by itself', () => {
  let progress = recordPovQuestions(emptyPovProgress(), 'lost-dog', 'present', {
    questions: 3,
    at: 10,
  });
  assert.equal(povVersionDone(progress, 'lost-dog', 'present'), false);
  assert.equal(povQuestionsDone(progress, 'lost-dog', 'present'), 3);
  assert.equal(povStoryDone(POV_STORIES[0], progress), 0);
  assert.ok(progress.stories['lost-dog']);
});

test('markPovRewrite completes the version and keeps the best score', () => {
  let progress = markPovRewrite(emptyPovProgress(), 'lost-dog', 'present', {
    targetKey: 'past',
    accuracy: 78,
    at: 20,
  });
  assert.equal(povVersionDone(progress, 'lost-dog', 'present'), true);
  assert.equal(povRewriteBest(progress, 'lost-dog', 'present', 'past'), 78);
  assert.equal(progress.stories['lost-dog'].versions.present.rewrites.past.attempts, 1);

  progress = markPovRewrite(progress, 'lost-dog', 'present', {
    targetKey: 'past',
    accuracy: 92,
    at: 30,
  });
  assert.equal(povRewriteBest(progress, 'lost-dog', 'present', 'past'), 92);
  assert.equal(progress.stories['lost-dog'].versions.present.rewrites.past.attempts, 2);

  progress = markPovRewrite(progress, 'lost-dog', 'present', {
    targetKey: 'past',
    accuracy: 60,
    at: 40,
  });
  assert.equal(povRewriteBest(progress, 'lost-dog', 'present', 'past'), 92);

  const invalid = markPovRewrite(progress, 'lost-dog', 'nope', {
    targetKey: 'past',
    accuracy: 100,
  });
  assert.equal(povRewriteBest(invalid, 'lost-dog', 'present', 'past'), 92);
});
