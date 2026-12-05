import MetricChart from './MetricChart.jsx';
import Status from './Status.jsx';
import { percentChange } from '../data/transform.js';

const percent = value => `${(value * 100).toFixed(2)}%`;

function signed(value) {
  if (value === null) return 'n/a';
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(2)}%`;
}

function Figure({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-4">
      <dt className="text-slate">{label}</dt>
      <dd className="font-display text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
    </div>
  );
}

function Significance({ resource }) {
  if (resource.status === 'loading') return <p className="mt-5 text-sm text-slate">Loading paired significance results…</p>;
  if (resource.status === 'error') return <p className="mt-5 text-sm text-slate">Significance results unavailable: {resource.message}</p>;
  if (!resource.data.available) {
    return <p className="mt-5 rounded-xl bg-paper px-4 py-3 text-sm leading-relaxed text-slate">
      Paired significance results are not available in this checkout yet. Run the evaluation and export steps to generate them.
    </p>;
  }
  const mlComparisons = resource.data.rows.filter(row => row.modelB === 'ml');
  const baselineComparisons = resource.data.rows.filter(row => row.modelA === 'traditional' && row.modelB === 'adaptive');
  const mlOutperforms = mlComparisons.length === 6 && mlComparisons.every(row => row.significant && row.meanDifference > 0);
  const maxMlP = mlComparisons.length ? Math.max(...mlComparisons.map(row => row.pAdjusted)) : null;
  const baselineMaxP = baselineComparisons.length ? Math.max(...baselineComparisons.map(row => row.pAdjusted)) : null;
  return (
    <div className="mt-5 rounded-2xl border border-rule bg-paper px-5 py-4 text-sm leading-relaxed">
      <p>
        <strong>ML ranker:</strong>{' '}
        {mlOutperforms
          ? `higher than both profile baselines across all three metrics after Holm correction (adjusted p ≤ ${maxMlP.toFixed(4)}).`
          : mlComparisons.length
            ? 'the pairwise results do not show higher scores across every metric after correction.'
            : 'pairwise significance results for the ML ranker are not available in this checkout.'}
      </p>
      <p className="mt-2 text-slate">
        <strong className="text-ink">Adaptive vs. traditional:</strong>{' '}
        {baselineMaxP !== null && baselineComparisons.every(row => !row.significant)
          ? `no metric difference reached significance (largest adjusted p = ${baselineMaxP.toFixed(4)}).`
          : 'see the exported evaluation data for the paired comparison.'}
      </p>
      <p className="mt-2 text-xs text-slate">Paired user-level sign-flip tests and 95% bootstrap intervals; Holm correction across nine comparisons.</p>
    </div>
  );
}

function BehaviorSummary({ resource }) {
  if (resource.status === 'ready' && !resource.data.available) {
    return <p className="mt-5 text-sm text-slate">Observed watch-time and completion summaries appear after the Spark export runs.</p>;
  }
  return (
    <Status resource={resource}>
      {data => (
        <div className="mt-7 rounded-2xl border border-rule bg-paper px-5 py-4">
          <h3 className="font-display text-lg font-semibold tracking-tight">Observed test-log behavior</h3>
          <dl className="mt-3 grid gap-4 sm:grid-cols-3">
            <div><dt className="text-xs text-slate">Mean watch time</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{data.mean_watch_time_seconds.toFixed(2)} s</dd></div>
            <div><dt className="text-xs text-slate">Mean completion rate</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{(data.mean_completion_rate * 100).toFixed(2)}%</dd></div>
            <div><dt className="text-xs text-slate">Observed interactions</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{data.n_interactions.toLocaleString()}</dd></div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-slate">Descriptive averages across observed interactions in the time-based test split; these are not model-attributed ranking outcomes.</p>
        </div>
      )}
    </Status>
  );
}

export default function Results({ scores, significance, behavior }) {
  const hasMlRanker = scores.status === 'ready' && Boolean(scores.data.ml);
  const title = scores.status === 'ready' && !hasMlRanker
    ? 'Recommendation models, one shared evaluation'
    : 'Three recommenders, one shared evaluation';

  return (
    <section id="results" className="bg-mist py-24 sm:py-32">
      <div className="shell grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="section-lede mt-5">
            The traditional baseline weights views equally, and the adaptive baseline gives recent interactions more weight.
            {hasMlRanker && ' The ML ranker learns a logistic model from earlier profile features and later training-period engagement labels.'}
          </p>
          {scores.status === 'ready' && (
            <dl className="mt-9 divide-y divide-rule border-y border-rule">
              <Figure label="Traditional Precision@10" value={percent(scores.data.traditional.precision)} />
              <Figure label="Adaptive Precision@10" value={percent(scores.data.adaptive.precision)} />
              <Figure label="ML ranker Precision@10" value={scores.data.ml ? percent(scores.data.ml.precision) : '—'} />
              <Figure
                label="Adaptive precision change"
                value={signed(percentChange(scores.data.traditional.precision, scores.data.adaptive.precision))}
              />
            </dl>
          )}
          <dl className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { value: scores.status === 'ready' ? (scores.data.traditional.userCount?.toLocaleString() ?? '—') : '—', label: 'evaluation users', detail: 'paired candidate evaluation cohort' },
              { value: '9.37M', label: 'training rows', detail: '9,365,774 interactions' },
              { value: '2.35M', label: 'test rows', detail: '2,347,271 interactions' }
            ].map(item => (
              <div key={item.label} className="rounded-2xl border border-rule bg-paper/80 px-3 py-4 sm:px-4">
                <dt className="mt-1 text-[0.7rem] leading-snug text-slate sm:text-xs">{item.label}</dt>
                <dd className="mt-1 font-display text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{item.value}</dd>
                <dd className="mt-1 hidden text-[0.7rem] leading-snug text-slate/80 lg:block">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <Status resource={scores}>{data => <MetricChart scores={data} />}</Status>
          <div className="mt-6 space-y-3 text-sm leading-relaxed text-slate">
            <p>
              Logs are split by time, the earlier 80% for profiles and the rest for testing. Each eligible user is ranked
              over up to 10 later videos they engaged with and up to 50 sampled videos with no record of them watching.
            </p>
            <p>
              Evaluation uses sampled candidates and unobserved videos as assumed negatives. Results are not full-catalog
              performance.
            </p>
          </div>
          <div className="mt-9">
            <h3 className="font-display text-xl font-semibold tracking-tight">Paired user-level significance</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate">
              Paired user-level tests compare models on the same users and adjust for nine model-and-metric comparisons.
            </p>
            <Significance resource={significance} />
            <BehaviorSummary resource={behavior} />
          </div>
        </div>
      </div>
    </section>
  );
}
