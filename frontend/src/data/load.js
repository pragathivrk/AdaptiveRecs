import { useEffect, useState } from 'react';
import { toInterestsByUser, toModelScores, toRecommendationsByUser, toSignificance } from './transform.js';

async function request(path) {
  const response = await fetch(path);
  if (!response.ok) {
    let message = `API request failed (HTTP ${response.status}).`;
    try {
      const body = await response.json();
      if (body.detail) message = body.detail;
    } catch {
      // Keep the HTTP status message if the server did not return JSON.
    }
    throw new Error(message);
  }
  return response.json();
}

const emptyRows = { status: 'ready', data: { byUser: new Map(), isSample: false } };

async function loadScores() {
  const data = await request('/api/models/scores');
  return {
    traditional: toModelScores([{ ...data.traditional, n_users: String(data.traditional.userCount ?? '') }], 'traditional API response'),
    adaptive: toModelScores([{ ...data.adaptive, n_users: String(data.adaptive.userCount ?? '') }], 'adaptive API response'),
    ml: data.ml ? toModelScores([{ ...data.ml, n_users: String(data.ml.userCount ?? '') }], 'ML API response') : null
  };
}

async function loadSignificance() {
  const data = await request('/api/significance');
  return { available: data.available, rows: data.available ? toSignificance(data.rows) : [] };
}

async function loadBehaviorMetrics() {
  return request('/api/metrics/behavior');
}

async function loadUsers() {
  const data = await request('/api/users');
  return { users: data.users.sort((a, b) => a.user_id - b.user_id), isSample: data.is_sample };
}

async function loadInterests(userId) {
  const data = await request(`/api/users/${userId}/interests`);
  const rows = data.interests.map(row => ({
    user_id: String(data.user_id),
    tag: row.tag,
    interest_score: String(row.score),
    interaction_count: String(row.interactions)
  }));
  return { byUser: toInterestsByUser(rows), isSample: data.is_sample };
}

async function loadRecommendations(userId) {
  const data = await request(`/api/users/${userId}/recommendations`);
  const rows = data.recommendations.map(row => ({
    user_id: String(data.user_id),
    rank: String(row.rank),
    video_id: String(row.videoId),
    recommendation_score: String(row.score)
  }));
  return { byUser: toRecommendationsByUser(rows), isSample: data.is_sample };
}

function useResource(key, loader) {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    let active = true;
    if (key === null && loader !== loadScores && loader !== loadSignificance && loader !== loadUsers) {
      setState(emptyRows);
      return () => { active = false; };
    }
    setState({ status: 'loading' });
    loader(key).then(
      data => active && setState({ status: 'ready', data }),
      error => active && setState({ status: 'error', message: error.message })
    );
    return () => { active = false; };
  }, [key, loader]);
  return state;
}

export const useScores = () => useResource('scores', loadScores);
export const useSignificance = () => useResource('significance', loadSignificance);
export const useBehaviorMetrics = () => useResource('behavior', loadBehaviorMetrics);
export const useUsers = () => useResource('users', loadUsers);
export const useRecommendations = userId => useResource(userId, loadRecommendations);
export const useInterests = userId => useResource(userId, loadInterests);
