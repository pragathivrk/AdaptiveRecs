import MetricChart from './MetricChart.jsx';
import Status from './Status.jsx';
import { percentChange } from '../data/transform.js';
import { RESULT_TITLES, standing } from '../lib/standing.js';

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

export default function Results({ scores }) {
  const title = scores.status === 'ready' ? RESULT_TITLES[standing(scores.data)] : 'How the two models compare';

  return (
    <section id="results" className="bg-mist py-24 sm:py-32">
      <div className="shell grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="section-lede mt-5">
            Both models build a profile from the same earlier viewing, then rank videos for later viewing. The traditional
            one averages every view equally. The adaptive one weights recent views more.
          </p>
          {scores.status === 'ready' && (
            <dl className="mt-9 divide-y divide-rule border-y border-rule">
              <Figure label="Traditional Precision@10" value={percent(scores.data.traditional.precision)} />
              <Figure label="Adaptive Precision@10" value={percent(scores.data.adaptive.precision)} />
              <Figure
                label="Adaptive precision change"
                value={signed(percentChange(scores.data.traditional.precision, scores.data.adaptive.precision))}
              />
            </dl>
          )}
        </div>

        <div>
          <Status resource={scores}>{data => <MetricChart scores={data} />}</Status>
          <div className="mt-6 space-y-3 text-sm leading-relaxed text-slate">
            <p>
              Logs are split by time, the earlier 80% for profiles and the rest for testing. Fifty users are each ranked
              over up to 10 later videos they engaged with and up to 50 sampled videos with no record of them watching.
            </p>
            <p>
              Evaluation uses sampled candidates and unobserved videos as assumed negatives. Results are not full-catalog
              performance.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
