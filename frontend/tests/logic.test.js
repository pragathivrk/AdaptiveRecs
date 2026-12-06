import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/data/csv.js';
import {
  METRICS,
  percentChange,
  toInterestsByUser,
  toModelScores,
  toRecommendationsByUser,
  toSignificance,
  topInterests
} from '../src/data/transform.js';
import {
  COMPLETION_WEIGHT,
  DECAY_PER_DAY,
  HALF_LIFE_DAYS,
  SIGNALS,
  engagementScore,
  recencyWeight
} from '../src/lib/scoring.js';
import { standing } from '../src/lib/standing.js';
import { STAGES, terminalScript } from '../src/lib/pipeline.js';
import { rankPreview, relativeMatch } from '../src/lib/preview.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('frontend scoring constants match the shared Spark scoring helper', () => {
  const python = read('../../scripts/scoring.py');
  const constants = Object.fromEntries(
    [...python.matchAll(/^([A-Z_]+) = (-?\d+\.\d+)/gm)].map(([, name, value]) => [name, Number(value)])
  );
  assert.equal(constants.COMPLETION_WEIGHT, COMPLETION_WEIGHT);
  assert.equal(constants.RECENCY_DECAY_PER_DAY, DECAY_PER_DAY);
  for (const signal of SIGNALS) {
    const pyName = `${signal.column.replace(/^is_/, '').toUpperCase()}_WEIGHT`;
    assert.equal(constants[pyName], signal.weight, signal.column);
  }
});

test('engagement and recency scores', () => {
  assert.equal(engagementScore({}), 0);
  assert.ok(Math.abs(engagementScore({ completion: 0.85, like: true, longView: true }) - 0.69) < 1e-12);
  assert.equal(engagementScore({ completion: 4 }), COMPLETION_WEIGHT);
  assert.ok(engagementScore({ hate: true }) < 0);
  assert.equal(recencyWeight(-3), 1);
  assert.ok(Math.abs(recencyWeight(HALF_LIFE_DAYS) - 0.5) < 1e-12);
});

test('CSV parsing handles a byte order mark, quotes and CRLF', () => {
  assert.deepEqual(parseCsv('﻿a,b\r\n"1,5","say ""hi"""\r\n\r\n'), [{ a: '1,5', b: 'say "hi"' }]);
  assert.deepEqual(parseCsv(''), []);
});

test('model score and significance API transformations', () => {
  const score = toModelScores([{ precision: '0.3', recall: '0.2', ndcg: '0.4', n_users: '991' }], 'scores.csv');
  assert.deepEqual(score, { precision: 0.3, recall: 0.2, ndcg: 0.4, userCount: 991 });
  assert.deepEqual(METRICS.map(metric => metric.key), ['precision', 'recall', 'ndcg']);
  const [result] = toSignificance([{
    model_a: 'traditional', model_b: 'ml', metric: 'ndcg', n_users: '991',
    model_a_mean: '0.22', model_b_mean: '0.33', mean_difference: '0.11',
    ci_low: '0.09', ci_high: '0.12', p_adjusted: '0.001', significant_05: 'true'
  }]);
  assert.equal(result.modelA, 'traditional');
  assert.equal(result.modelB, 'ml');
  assert.equal(result.meanDifference, 0.11);
  assert.equal(result.significant, true);
});

test('relative change and model standing', () => {
  assert.equal(percentChange(0, 1), null);
  assert.ok(Math.abs(percentChange(0.2, 0.22) - 10) < 1e-12);
  assert.equal(standing({
    traditional: { precision: 0.2, recall: 0.2, ndcg: 0.2 },
    adaptive: { precision: 0.21, recall: 0.21, ndcg: 0.21 }
  }), 'ahead');
});

test('recommendation rows are grouped by user and sorted by rank', () => {
  const rows = [
    { user_id: '7', rank: '2', video_id: '30', recommendation_score: '0.8' },
    { user_id: '7', rank: '1', video_id: '20', recommendation_score: '0.2' }
  ];
  const users = toRecommendationsByUser(rows);
  assert.deepEqual(users.get(7).map(item => item.videoId), [20, 30]);
  assert.equal(users.get(7)[0].rank, 1);
  assert.throws(() => toRecommendationsByUser([{ video_id: '1' }]), /user_id/);
});

test('interests group by user and rank by score or interactions', () => {
  const byUser = toInterestsByUser(
    parseCsv('user_id,tag,interest_score,interaction_count\n1,4,0.9,2\n1,7,1.2E-1,30\n2,4,0.5,1\n')
  );
  assert.deepEqual(topInterests(byUser, 1).map(row => row.tag), ['4', '7']);
  assert.deepEqual(topInterests(byUser, 1, 'interactions').map(row => row.tag), ['7', '4']);
  assert.deepEqual(topInterests(byUser, 99), []);
});

test('pipeline stages reference real scripts and expose their commands', () => {
  for (const stage of STAGES) {
    const steps = terminalScript(stage, null);
    assert.ok(steps.some(step => step.type === 'command'));
    for (const { file } of stage.scripts) {
      assert.ok(read(`../../scripts/${file}`).length > 0, `${file} exists`);
      assert.ok(steps.some(step => step.text?.includes(file)), `${file} command appears`);
    }
  }
});

test('local preview boosts reorder cards without changing exported scores', () => {
  const rows = [
    { rank: 1, videoId: 10, score: 0.5 },
    { rank: 2, videoId: 20, score: 0.4 }
  ];
  const ranked = rankPreview(rows, { 20: 1 }, new Set(), 100);
  assert.deepEqual(ranked.map(row => row.videoId), [20, 10]);
  assert.equal(rows[1].score, 0.4);
  assert.equal(ranked[0].score, 0.4);
  assert.ok(ranked[0].previewScore > ranked[0].score);
});

test('relative match is scaled to the top candidate, not an unbounded probability', () => {
  assert.equal(relativeMatch(0.4, 0.5), 80);
  assert.equal(relativeMatch(0.8, 0.5), 100);
  assert.equal(relativeMatch(-0.1, 0.5), 0);
});

test('dismissed items disappear from the local preview list', () => {
  const rows = [
    { rank: 1, videoId: 10, score: 0.5 },
    { rank: 2, videoId: 20, score: 0.4 }
  ];
  assert.deepEqual(rankPreview(rows, {}, new Set([10]), 42).map(row => row.videoId), [20]);
});
