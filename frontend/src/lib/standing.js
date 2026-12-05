import { METRICS } from '../data/transform.js';

/** How the adaptive model compares with the traditional one across all metrics. */
export function standing({ traditional, adaptive }) {
  const differences = METRICS.map(({ key }) => adaptive[key] - traditional[key]);
  if (differences.every(d => d === 0)) return 'level';
  if (differences.every(d => d < 0)) return 'behind';
  if (differences.every(d => d > 0)) return 'ahead';
  return 'mixed';
}

export const RESULT_TITLES = {
  behind: 'Recency weighting trails, so far',
  ahead: 'Recency weighting ranks better',
  mixed: 'The two models split the metrics',
  level: 'The two models are level'
};

export const VERDICTS = {
  behind: {
    short: 'Not supported so far',
    detail:
      'The recency-weighted model has a lower mean than the all-history baseline on all three ranking metrics. Check the paired significance summary to see whether those differences are statistically distinguishable.'
  },
  ahead: {
    short: 'Higher means, uncertain difference',
    detail: 'The recency-weighted model has a higher mean than the all-history baseline on all three ranking metrics. Check the paired significance summary before interpreting the difference.'
  },
  mixed: {
    short: 'Inconclusive so far',
    detail: 'Neither model leads on all three metrics.'
  },
  level: {
    short: 'No difference so far',
    detail: 'Both models score the same on all three metrics.'
  }
};
