// Daily practice aggregation. One entry per calendar day keeps the progress
// view small and avoids storing every single attempt.

function dayKey(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function emptyStats() {
  return { days: {}, updatedAt: null };
}

export function addPractice(stats, { date = new Date(), seconds = 0, segments = 0, correct = 0, total = 0, reviews = 0 } = {}) {
  const base = stats && typeof stats === 'object' && stats.days ? stats : emptyStats();
  const key = dayKey(date);
  const current = base.days[key] || { seconds: 0, segments: 0, correct: 0, total: 0, reviews: 0 };
  const next = {
    ...base,
    days: {
      ...base.days,
      [key]: {
        seconds: current.seconds + Math.max(0, Math.round(Number(seconds) || 0)),
        segments: current.segments + Math.max(0, Math.round(Number(segments) || 0)),
        correct: current.correct + Math.max(0, Math.round(Number(correct) || 0)),
        total: current.total + Math.max(0, Math.round(Number(total) || 0)),
        reviews: (current.reviews || 0) + Math.max(0, Math.round(Number(reviews) || 0)),
      },
    },
    updatedAt: new Date().toISOString(),
  };
  return next;
}

export function summarizeStats(stats, { days = 14, now = new Date() } = {}) {
  const base = stats?.days && typeof stats.days === 'object' ? stats : emptyStats();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const series = [];
  let seconds = 0;
  let segments = 0;
  let correct = 0;
  let total = 0;
  let reviews = 0;
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = dayKey(date);
    const entry = base.days[key] || { seconds: 0, segments: 0, correct: 0, total: 0, reviews: 0 };
    series.push({ key, ...entry });
    seconds += entry.seconds;
    segments += entry.segments;
    correct += entry.correct;
    total += entry.total;
    reviews += entry.reviews || 0;
  }
  let activeDays = 0;
  let streak = 0;
  for (let offset = 0; offset < 365; offset += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const entry = base.days[dayKey(date)];
    if (entry && (entry.segments > 0 || entry.reviews > 0)) {
      activeDays += 1;
      if (offset === streak) streak += 1;
    } else if (offset === streak) {
      break;
    }
  }
  return {
    series,
    seconds,
    minutes: Math.round(seconds / 60),
    segments,
    correct,
    total,
    reviews,
    accuracy: total ? Math.round((correct / total) * 1000) / 10 : null,
    activeDays,
    streak,
  };
}
