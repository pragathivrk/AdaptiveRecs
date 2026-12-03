// Mirrors the formulas in scripts/engagement_analysis.py. Change both together.

export const SIGNALS = [
  { key: 'like', column: 'is_like', label: 'Liked', weight: 0.2 },
  { key: 'forward', column: 'is_forward', label: 'Shared', weight: 0.15 },
  { key: 'longView', column: 'long_view', label: 'Long view', weight: 0.15 },
  { key: 'comment', column: 'is_comment', label: 'Commented', weight: 0.1 },
  { key: 'hate', column: 'is_hate', label: 'Disliked', weight: -0.3 }
];

export const COMPLETION_WEIGHT = 0.4;
export const DECAY_PER_DAY = 0.05;
export const HALF_LIFE_DAYS = Math.LN2 / DECAY_PER_DAY;

export function engagementScore({ completion = 0, ...flags }) {
  const watched = Math.min(Math.max(completion, 0), 1);
  return SIGNALS.reduce(
    (score, signal) => score + (flags[signal.key] ? signal.weight : 0),
    COMPLETION_WEIGHT * watched
  );
}

export function recencyWeight(daysOld) {
  return Math.exp(-DECAY_PER_DAY * Math.max(daysOld, 0));
}
