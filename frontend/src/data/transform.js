// recommend_videos.py is run for this user, and the export carries no user column.
export const RECOMMENDATION_USER = 186;

export const METRICS = [
  { key: 'precision', label: 'Precision@10', help: 'Share of the ten picks the user went on to engage with.' },
  { key: 'recall', label: 'Recall@10', help: 'Share of the held-out videos they engaged with that made the top ten.' },
  { key: 'ndcg', label: 'NDCG@10', help: 'Like precision, but hits near the top of the list count for more.' }
];

function number(row, column, file) {
  const raw = row[column];
  const value = raw === undefined || raw.trim() === '' ? NaN : Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`${file} needs a numeric "${column}" column.`);
  }
  return value;
}

export function toModelScores(rows, file) {
  if (!rows.length) throw new Error(`${file} has no rows.`);
  return Object.fromEntries(METRICS.map(({ key }) => [key, number(rows[0], key, file)]));
}

export function percentChange(from, to) {
  return from === 0 ? null : ((to - from) / from) * 100;
}

export function toRecommendations(rows) {
  const file = 'recommendations.csv';
  return rows
    .map(row => ({
      videoId: number(row, 'video_id', file),
      score: number(row, 'recommendation_score', file)
    }))
    .sort((a, b) => b.score - a.score || a.videoId - b.videoId)
    .slice(0, 10);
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
