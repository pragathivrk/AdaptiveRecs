export const METRICS = [
  { key: 'precision', label: 'Precision@10', help: 'Share of the ten picks the user went on to engage with.' },
  { key: 'recall', label: 'Recall@10', help: 'Share of the held-out videos they engaged with that made the top ten.' },
  { key: 'ndcg', label: 'NDCG@10', help: 'Like precision, but hits near the top of the list count for more.' }
];

function number(row, column, file) {
  const raw = row[column];
  const value = raw === undefined || (typeof raw === 'string' && raw.trim() === '') ? NaN : Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`${file} needs a numeric "${column}" column.`);
  }
  return value;
}

export function toModelScores(rows, file) {
  if (!rows.length) throw new Error(`${file} has no rows.`);
  const userCount = rows[0].n_users ?? rows[0].userCount;
  return {
    ...Object.fromEntries(METRICS.map(({ key }) => [key, number(rows[0], key, file)])),
    userCount: userCount === undefined || userCount === '' ? null : Number(userCount)
  };
}

export function toSignificance(rows, file = 'significance.csv') {
  if (!rows.length) throw new Error(`${file} has no rows.`);
  return rows.map(row => ({
    modelA: row.model_a,
    modelB: row.model_b,
    metric: row.metric,
    nUsers: number(row, 'n_users', file),
    modelAMean: number(row, 'model_a_mean', file),
    modelBMean: number(row, 'model_b_mean', file),
    meanDifference: number(row, 'mean_difference', file),
    ciLow: number(row, 'ci_low', file),
    ciHigh: number(row, 'ci_high', file),
    pAdjusted: number(row, 'p_adjusted', file),
    significant: String(row.significant_05).toLowerCase() === 'true'
  }));
}

export function percentChange(from, to) {
  return from === 0 ? null : ((to - from) / from) * 100;
}

export function toRecommendationsByUser(rows) {
  const file = 'recommendations.csv';
  const users = new Map();
  for (const row of rows) {
    const userId = number(row, 'user_id', file);
    if (!users.has(userId)) users.set(userId, []);
    users.get(userId).push({
      rank: number(row, 'rank', file),
      videoId: number(row, 'video_id', file),
      score: number(row, 'recommendation_score', file)
    });
  }
  for (const items of users.values()) {
    items.sort((a, b) => a.rank - b.rank || b.score - a.score || a.videoId - b.videoId);
  }
  return users;
}

/** Groups interest rows by user so switching users stays quick on large exports. */
export function toInterestsByUser(rows) {
  const file = 'interests.csv';
  const users = new Map();
  for (const row of rows) {
    const userId = number(row, 'user_id', file);
    if (!users.has(userId)) users.set(userId, []);
    users.get(userId).push({
      tag: row.tag,
      score: number(row, 'interest_score', file),
      interactions: number(row, 'interaction_count', file)
    });
  }
  return users;
}

/** A user's strongest tags, ranked by `by`: "score" or "interactions". */
export function topInterests(byUser, userId, by = 'score', limit = 10) {
  return [...(byUser.get(userId) ?? [])]
    .sort((a, b) => b[by] - a[by] || String(a.tag).localeCompare(String(b.tag), undefined, { numeric: true }))
    .slice(0, limit);
}
