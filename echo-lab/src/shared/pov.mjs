// POV stories: the same mini-story told from different points of view, based
// on the method popularized by A.J. Hoge (Effortless English). The learner
// hears the story in the present, then in the past, then in the future, and
// answers mini-story questions aloud before hearing the model answer.
//
// The stories below are original and written for this app; they follow the
// method (short sentences, repetition, one situation per story, questions with
// two options) without reproducing the author's copyrighted material.

export const POV_VERSION_META = [
  { key: 'present', label: 'Presente', hint: 'o que acontece agora' },
  { key: 'past', label: 'Passado', hint: 'o que aconteceu' },
  { key: 'future', label: 'Futuro', hint: 'o que vai acontecer' },
];

export const POV_STORIES = [
  {
    id: 'lost-dog',
    title: 'The Lost Dog',
    level: 'A1',
    levelLabel: 'iniciante',
    minutes: 6,
    blurb: 'Ana leva Tico ao parque. O cão vê um gato e foge.',
    focus: 'verbo to have, ações do dia a dia, porque',
    versions: {
      present: {
        text:
          'Ana has a small brown dog. His name is Tico. Every morning, Ana and Tico walk in the park. Today Tico sees a cat and runs away. Ana looks for Tico. She calls his name. She is worried because Tico is afraid of cars. A boy finds Tico near the lake. The boy gives Tico some water. Ana sees them and smiles. She says thank you. Tico wags his tail.',
        questions: [
          { q: 'Does Ana have a cat or a dog?', a: 'She has a dog. Ana has a small brown dog.' },
          { q: 'Is the dog big or small?', a: 'The dog is small. Tico is a small brown dog.' },
          { q: 'Why does Tico run away?', a: 'Because he sees a cat. Tico sees a cat and runs away.' },
        ],
      },
      past: {
        text:
          'Ana had a small brown dog. His name was Tico. Every morning, Ana and Tico walked in the park. Yesterday Tico saw a cat and ran away. Ana looked for Tico. She called his name. She was worried because Tico was afraid of cars. A boy found Tico near the lake. The boy gave Tico some water. Ana saw them and smiled. She said thank you. Tico wagged his tail.',
        questions: [
          { q: 'Did Ana have a cat or a dog?', a: 'She had a dog. Ana had a small brown dog.' },
          { q: 'Was Tico afraid of cars?', a: 'Yes, he was. Tico was afraid of cars.' },
          { q: 'Who found Tico?', a: 'A boy found Tico near the lake.' },
        ],
      },
      future: {
        text:
          'Ana will have a small brown dog. His name will be Tico. Every morning, Ana and Tico will walk in the park. Tomorrow Tico will see a cat and will run away. Ana will look for Tico. She will call his name. She will be worried because Tico will be afraid of cars. A boy will find Tico near the lake. The boy will give Tico some water. Ana will see them and smile. She will say thank you. Tico will wag his tail.',
        questions: [
          { q: 'Will Ana have a cat or a dog?', a: 'She will have a dog. Ana will have a small brown dog.' },
          { q: 'Will Tico run away?', a: 'Yes, he will. Tico will see a cat and will run away.' },
          { q: 'Who will find Tico?', a: 'A boy will find Tico near the lake.' },
        ],
      },
    },
  },
  {
    id: 'new-job',
    title: 'A New Job',
    level: 'A2',
    levelLabel: 'básico',
    minutes: 7,
    blurb: 'Pedro trabalha numa padaria e estuda inglês todas as noites.',
    focus: 'presente simples, passado regular, futuro com will',
    versions: {
      present: {
        text:
          'Pedro lives in a small apartment in São Paulo. He works in a bakery. He starts work at five in the morning. He makes bread and cakes. He likes his job, but he wants to speak better English. Every night, he studies English for thirty minutes. His sister helps him. She is a teacher. She asks him questions and he answers. He feels happy because he is learning.',
        questions: [
          { q: 'Where does Pedro live?', a: 'He lives in São Paulo. Pedro lives in a small apartment in São Paulo.' },
          { q: 'Does he work in a bakery or in a bank?', a: 'He works in a bakery.' },
          { q: 'Why does he study English?', a: 'Because he wants to speak better English.' },
        ],
      },
      past: {
        text:
          'Pedro lived in a small apartment in São Paulo. He worked in a bakery. He started work at five in the morning. He made bread and cakes. He liked his job, but he wanted to speak better English. Every night, he studied English for thirty minutes. His sister helped him. She was a teacher. She asked him questions and he answered. He felt happy because he was learning.',
        questions: [
          { q: 'Where did Pedro live?', a: 'He lived in São Paulo. Pedro lived in a small apartment in São Paulo.' },
          { q: 'Did he work in a bakery?', a: 'Yes, he did. He worked in a bakery.' },
          { q: 'Who helped him?', a: 'His sister helped him. She was a teacher.' },
        ],
      },
      future: {
        text:
          'Pedro will live in a small apartment in São Paulo. He will work in a bakery. He will start work at five in the morning. He will make bread and cakes. He will like his job, but he will want to speak better English. Every night, he will study English for thirty minutes. His sister will help him. She will be a teacher. She will ask him questions and he will answer. He will feel happy because he will be learning.',
        questions: [
          { q: 'Where will Pedro live?', a: 'He will live in São Paulo. Pedro will live in a small apartment in São Paulo.' },
          { q: 'Will his sister help him?', a: 'Yes, she will. His sister will help him.' },
          { q: 'How will he feel?', a: 'He will feel happy because he will be learning.' },
        ],
      },
    },
  },
  {
    id: 'airport-mistake',
    title: 'The Airport Mistake',
    level: 'B1',
    levelLabel: 'intermediário',
    minutes: 8,
    blurb: 'Lena viaja para Londres e quase perde o voo por causa do passaporte.',
    focus: 'passado simples, past continuous, viagem',
    versions: {
      present: {
        text:
          'Lena travels to London for a work meeting. She arrives at the airport early. She has two bags and a small backpack. She buys a coffee and sits near the gate. She hears an announcement and looks at the screen. Her flight is boarding now. She runs to the gate, but her passport is not in her bag. She feels nervous. She checks her pockets. The passport is in her jacket. She laughs and boards the plane.',
        questions: [
          { q: 'Where does Lena travel?', a: 'She travels to London. Lena travels to London for a work meeting.' },
          { q: 'Why does she travel?', a: 'For a work meeting. She travels to London for a work meeting.' },
          { q: 'Where is the passport?', a: 'It is in her jacket. The passport is in her jacket.' },
        ],
      },
      past: {
        text:
          'Lena traveled to London for a work meeting. She arrived at the airport early. She had two bags and a small backpack. She bought a coffee and sat near the gate. She heard an announcement and looked at the screen. Her flight was boarding. She ran to the gate, but her passport was not in her bag. She felt nervous. She checked her pockets. The passport was in her jacket. She laughed and boarded the plane.',
        questions: [
          { q: 'Did Lena travel to London?', a: 'Yes, she did. Lena traveled to London for a work meeting.' },
          { q: 'Was her passport in her bag?', a: 'No, it was not. The passport was in her jacket.' },
          { q: 'How did she feel?', a: 'She felt nervous, and then she laughed.' },
        ],
      },
      future: {
        text:
          'Lena will travel to London for a work meeting. She will arrive at the airport early. She will have two bags and a small backpack. She will buy a coffee and sit near the gate. She will hear an announcement and look at the screen. Her flight will be boarding. She will run to the gate, but her passport will not be in her bag. She will feel nervous. She will check her pockets. The passport will be in her jacket. She will laugh and board the plane.',
        questions: [
          { q: 'Will Lena travel to London?', a: 'Yes, she will. Lena will travel to London for a work meeting.' },
          { q: 'Where will the passport be?', a: 'It will be in her jacket. The passport will be in her jacket.' },
          { q: 'How will she feel?', a: 'She will feel nervous, and then she will laugh.' },
        ],
      },
    },
  },
];

export function getPovStory(id) {
  return POV_STORIES.find((story) => story.id === id) || null;
}

export function povVersionMeta(key) {
  return POV_VERSION_META.find((version) => version.key === key) || POV_VERSION_META[0];
}

export function povVersionKeys() {
  return POV_VERSION_META.map((version) => version.key);
}

export function splitSentences(text) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const parts = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
  return parts.map((part) => part.trim()).filter(Boolean);
}

/**
 * Breaks a text into chunks short enough for the local TTS model, preferring
 * sentence boundaries and falling back to word boundaries for huge sentences.
 */
export function splitForSpeech(text, maxChars = 420) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const limit = Math.max(80, Math.floor(Number(maxChars) || 420));
  if (clean.length <= limit) return [clean];
  const chunks = [];
  let current = '';
  const push = () => {
    if (current) {
      chunks.push(current);
      current = '';
    }
  };
  for (const sentence of splitSentences(clean)) {
    if (sentence.length > limit) {
      push();
      let line = '';
      for (const word of sentence.split(' ')) {
        if (!line) line = word;
        else if (`${line} ${word}`.length <= limit) line += ` ${word}`;
        else {
          chunks.push(line);
          line = word;
        }
      }
      if (line) chunks.push(line);
      continue;
    }
    if (!current) current = sentence;
    else if (`${current} ${sentence}`.length <= limit) current += ` ${sentence}`;
    else {
      push();
      current = sentence;
    }
  }
  push();
  return chunks;
}

function toInt(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : fallback;
}

function toPositive(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function emptyPovProgress() {
  return { version: 1, stories: {} };
}

function normalizeRewrites(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const target of povVersionKeys()) {
    const entry = raw[target];
    if (!entry || typeof entry !== 'object') continue;
    const attempts = Math.max(0, Math.min(99, toInt(entry.attempts)));
    const best = Math.max(0, Math.min(100, toInt(entry.best)));
    if (!attempts && !best) continue;
    out[target] = { attempts, best, at: toPositive(entry.at) };
  }
  return out;
}

export function normalizePovProgress(raw) {
  const out = emptyPovProgress();
  if (!raw || typeof raw !== 'object') return out;
  const stories = raw.stories && typeof raw.stories === 'object' ? raw.stories : {};
  for (const storyId of Object.keys(stories)) {
    const story = stories[storyId];
    if (!story || typeof story !== 'object') continue;
    const versions = {};
    for (const key of povVersionKeys()) {
      const entry = story.versions?.[key];
      if (!entry || typeof entry !== 'object') continue;
      const rewrites = normalizeRewrites(entry.rewrites);
      const questions = Math.max(0, Math.min(99, toInt(entry.questions)));
      const done = entry.done ? 1 : 0;
      if (!done && !questions && !Object.keys(rewrites).length) continue;
      versions[key] = { done, questions, rewrites, at: toPositive(entry.at) };
    }
    if (!Object.keys(versions).length) continue;
    out.stories[storyId] = {
      versions,
      lastAt: toPositive(story.lastAt),
    };
  }
  return out;
}

function versionContext(base, storyId, versionKey) {
  const story = base.stories[storyId] || { versions: {} };
  const previous = story.versions[versionKey] || {
    done: 0,
    questions: 0,
    rewrites: {},
    at: 0,
  };
  return { story, previous };
}

function commitVersion(base, storyId, story, versionKey, entry, at) {
  story.versions = { ...story.versions, [versionKey]: entry };
  story.lastAt = Math.max(toPositive(story.lastAt), toPositive(at));
  base.stories[storyId] = story;
  return base;
}

/** Marks the version as completed (used by the rewrite exercise). */
export function markPovVersion(
  progress,
  storyId,
  versionKey,
  { questions = 0, at = Date.now() } = {},
) {
  const base = normalizePovProgress(progress);
  if (!storyId || !povVersionKeys().includes(versionKey)) return base;
  const { story, previous } = versionContext(base, storyId, versionKey);
  return commitVersion(
    base,
    storyId,
    story,
    versionKey,
    {
      ...previous,
      done: 1,
      questions: Math.max(previous.questions, Math.min(99, toInt(questions))),
      at: Math.max(previous.at, toPositive(at)),
    },
    at,
  );
}

/** Records mini-story questions without completing the version. */
export function recordPovQuestions(
  progress,
  storyId,
  versionKey,
  { questions = 0, at = Date.now() } = {},
) {
  const base = normalizePovProgress(progress);
  if (!storyId || !povVersionKeys().includes(versionKey)) return base;
  const { story, previous } = versionContext(base, storyId, versionKey);
  return commitVersion(
    base,
    storyId,
    story,
    versionKey,
    {
      ...previous,
      questions: Math.max(previous.questions, Math.min(99, toInt(questions))),
      at: Math.max(previous.at, toPositive(at)),
    },
    at,
  );
}

/**
 * Records a rewrite attempt (the learner rewrites one version into another)
 * and marks the source version as completed.
 */
export function markPovRewrite(
  progress,
  storyId,
  versionKey,
  { targetKey, accuracy = 0, at = Date.now() } = {},
) {
  const base = normalizePovProgress(progress);
  if (
    !storyId ||
    !povVersionKeys().includes(versionKey) ||
    !povVersionKeys().includes(targetKey)
  ) {
    return base;
  }
  const { story, previous } = versionContext(base, storyId, versionKey);
  const target = previous.rewrites?.[targetKey] || { attempts: 0, best: 0, at: 0 };
  const score = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  return commitVersion(
    base,
    storyId,
    story,
    versionKey,
    {
      ...previous,
      done: 1,
      rewrites: {
        ...previous.rewrites,
        [targetKey]: {
          attempts: Math.min(99, toInt(target.attempts) + 1),
          best: Math.max(toInt(target.best), score),
          at: toPositive(at),
        },
      },
      at: Math.max(previous.at, toPositive(at)),
    },
    at,
  );
}

/** The tense a version is rewritten into (present → past → future → present). */
export function povRewriteTarget(versionKey) {
  const keys = povVersionKeys();
  const index = keys.indexOf(versionKey);
  return keys[(index + 1) % keys.length];
}

export function povRewriteBest(progress, storyId, versionKey, targetKey) {
  return toInt(
    normalizePovProgress(progress).stories[storyId]?.versions?.[versionKey]?.rewrites?.[
      targetKey
    ]?.best,
  );
}

export function povStoryDone(story, progress) {
  if (!story) return 0;
  const versions = normalizePovProgress(progress).stories[story.id]?.versions || {};
  return povVersionKeys().filter((key) => versions[key]?.done).length;
}

export function povSummary(stories = POV_STORIES, progress = emptyPovProgress()) {
  const normalized = normalizePovProgress(progress);
  const total = stories.length * povVersionKeys().length;
  let done = 0;
  for (const story of stories) {
    done += povStoryDone(story, normalized);
  }
  return { done, total };
}

export function povVersionDone(progress, storyId, versionKey) {
  return Boolean(normalizePovProgress(progress).stories[storyId]?.versions?.[versionKey]?.done);
}

export function povQuestionsDone(progress, storyId, versionKey) {
  return toInt(
    normalizePovProgress(progress).stories[storyId]?.versions?.[versionKey]?.questions,
  );
}
