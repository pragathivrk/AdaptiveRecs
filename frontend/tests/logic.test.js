import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/data/csv.js';
import {
  percentChange,
  toInterestsByUser,
  toModelScores,
  toRecommendations,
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

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const scoresFor = name => toModelScores(parseCsv(read(`../../dashboard/data/${name}.csv`)), `${name}.csv`);

test('scoring weights match engagement_analysis.py', () => {
  const python = read('../../scripts/engagement_analysis.py');
  const weights = Object.fromEntries(
    [...python.matchAll(/(\d\.\d+) \* col\("(\w+)"\)/g)].map(([, weight, column]) => [column, Number(weight)])
  );
  assert.equal(weights.completion_rate, COMPLETION_WEIGHT);
  for (const signal of SIGNALS) assert.equal(weights[signal.column], Math.abs(signal.weight), signal.column);
  assert.equal(Number(python.match(/exp\(-(\d\.\d+) \*/)[1]), DECAY_PER_DAY);
});

test('engagement and recency scores', () => {
  assert.equal(engagementScore({}), 0);
  assert.ok(Math.abs(engagementScore({ completion: 0.85, like: true, longView: true }) - 0.69) < 1e-12);
  assert.equal(engagementScore({ completion: 4 }), COMPLETION_WEIGHT);
  assert.ok(engagementScore({ hate: true }) < 0);
  assert.equal(recencyWeight(-3), 1);
  assert.ok(Math.abs(recencyWeight(HALF_LIFE_DAYS) - 0.5) < 1e-12);
});

test('parseCsv handles a byte order mark, quotes and CRLF', () => {
  assert.deepEqual(parseCsv('﻿a,b\r\n"1,5","say ""hi"""\r\n\r\n'), [{ a: '1,5', b: 'say "hi"' }]);
  assert.deepEqual(parseCsv(''), []);
});

test('committed model scores load and compare as the dashboard did', () => {
  const traditional = scoresFor('traditional');
  const adaptive = scoresFor('adaptive');
  assert.equal(traditional.precision.toFixed(3), '0.220');
  assert.equal(adaptive.precision.toFixed(3), '0.202');
  assert.equal(percentChange(traditional.precision, adaptive.precision).toFixed(2), '-8.18');
  assert.equal(standing({ traditional, adaptive }), 'behind');
  assert.equal(standing({ traditional: adaptive, adaptive: traditional }), 'ahead');
  assert.equal(percentChange(0, 1), null);
});

test('recommendations are the ten highest scores', () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ video_id: String(i), recommendation_score: String(i / 10) }));
  const items = toRecommendations(rows);
  assert.equal(items.length, 10);
  assert.equal(items[0].videoId, 11);
  assert.throws(() => toRecommendations([{ video_id: '1' }]), /recommendation_score/);
});

test('interests group by user and rank by score or views', () => {
  const byUser = toInterestsByUser(
    parseCsv('user_id,tag,interest_score,interaction_count\n1,4,0.9,2\n1,7,1.2E-1,30\n2,4,0.5,1\n')
  );
  assert.deepEqual(topInterests(byUser, 1).map(row => row.tag), ['4', '7']);
  assert.deepEqual(topInterests(byUser, 1, 'interactions').map(row => row.tag), ['7', '4']);
  assert.deepEqual(topInterests(byUser, 99), []);
});

test('every script in the pipeline exists and prints its message', () => {
  for (const stage of STAGES) {
    for (const { file, message } of stage.scripts) {
      assert.ok(read(`../../scripts/${file}`).includes(`"${message}"`), `${file}: ${message}`);
    }
    assert.ok(terminalScript(stage, null).some(step => step.type === 'command'));
  }
});
