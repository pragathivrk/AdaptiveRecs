const clamp = value => Math.max(0, Math.min(100, value));

export function previewSignalGain(bias) {
  return 0.04 + (clamp(bias) / 100) * 0.24;
}

export function relativeMatch(score, maxScore) {
  return clamp((score / Math.max(maxScore, 0.000001)) * 100);
}

export function rankPreview(items, boosts, dismissed, bias) {
  const maxScore = Math.max(...items.map(item => item.score), 0.000001);
  const gain = previewSignalGain(bias);
  return items
    .filter(item => !dismissed.has(item.videoId))
    .map(item => {
      const previewScore = item.score + (boosts[item.videoId] ?? 0) * maxScore * gain;
      return { ...item, previewScore, match: relativeMatch(previewScore, maxScore) };
    })
    .sort((a, b) => b.previewScore - a.previewScore || a.rank - b.rank);
}
