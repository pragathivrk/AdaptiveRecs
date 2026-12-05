import { useState } from 'react';
import { METRICS } from '../data/transform.js';

const SERIES = [
  { key: 'traditional', label: 'Traditional', color: 'bg-amber' },
  { key: 'adaptive', label: 'Adaptive', color: 'bg-blue' },
  { key: 'ml', label: 'ML ranker', color: 'bg-slate-500' }
];

const format = value => value.toFixed(3);

function Table({ scores, series }) {
  return (
    <table className="mt-6 w-full text-left tabular-nums">
      <thead>
        <tr className="border-b border-rule text-sm text-slate">
          <th scope="col" className="py-2 font-medium">
            Metric
          </th>
          {series.map(series => (
            <th key={series.key} scope="col" className="py-2 text-right font-medium">
              {series.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {METRICS.map(metric => (
          <tr key={metric.key} className="border-b border-rule">
            <th scope="row" className="py-3 font-medium">
              {metric.label}
            </th>
            {series.map(series => (
              <td key={series.key} className="py-3 text-right">
                {format(scores[series.key][metric.key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Bars({ scores, series }) {
  const [active, setActive] = useState(null);
  const peak = Math.max(...series.flatMap(s => METRICS.map(m => scores[s.key][m.key])));
  const max = Math.min(1, Math.max(0.1, Math.ceil(peak * 11.5) / 10));
  const ticks = [0, 1 / 3, 2 / 3, 1].map(t => t * max);

  return (
    <div className="mt-6">
      {METRICS.map(metric => {
        const difference = scores.adaptive[metric.key] - scores.traditional[metric.key];
        const summary = series.map(s => `${s.label} ${format(scores[s.key][metric.key])}`).join(', ');
        return (
          <div
            key={metric.key}
            tabIndex={0}
            role="group"
            aria-label={`${metric.label}: ${summary}`}
            className="relative -mx-3 rounded-xl px-3 py-4 transition-colors hover:bg-mist focus-visible:bg-mist"
            onMouseEnter={() => setActive(metric.key)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(metric.key)}
            onBlur={() => setActive(null)}
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium">{metric.label}</span>
              {active === metric.key && (
                <span className="text-sm text-slate tabular-nums">
                  Adaptive {difference >= 0 ? '+' : '−'}
                  {format(Math.abs(difference))}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm leading-snug text-slate">{metric.help}</p>
            <div className="relative mt-3 mr-14 space-y-0.5">
              {ticks.map(tick => (
                <span
                  key={tick}
                  className="absolute -inset-y-1 border-l border-rule"
                  style={{ left: `${(tick / max) * 100}%` }}
                />
              ))}
              {series.map(series => {
                const value = scores[series.key][metric.key];
                const width = `${(Math.max(0, value) / max) * 100}%`;
                return (
                  <div key={series.key} className="relative h-4">
                    <span className={`absolute inset-y-0 left-0 rounded-r-[4px] ${series.color}`} style={{ width }} />
                    <span className="absolute top-1/2 -translate-y-1/2 pl-2 text-xs tabular-nums" style={{ left: width }}>
                      {format(value)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="relative mr-14 h-5 text-xs text-slate tabular-nums" aria-hidden="true">
        {ticks.map(tick => (
          <span key={tick} className="absolute -translate-x-1/2" style={{ left: `${(tick / max) * 100}%` }}>
            {Number(tick.toFixed(2))}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function MetricChart({ scores }) {
  const [asTable, setAsTable] = useState(false);
  const series = SERIES.filter(item => scores[item.key]);
  return (
    <figure className="rounded-3xl border border-rule bg-paper p-6 sm:p-8">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <ul className="flex gap-5 text-sm">
          {series.map(series => (
            <li key={series.key} className="flex items-center gap-2">
              <span className={`size-3 rounded-[3px] ${series.color}`} aria-hidden="true" />
              {series.label}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setAsTable(value => !value)}
          className="rounded-full border border-rule px-3.5 py-1.5 text-sm hover:border-ink"
        >
          {asTable ? 'Show chart' : 'Show table'}
        </button>
      </figcaption>
      {asTable ? <Table scores={scores} series={series} /> : <Bars scores={scores} series={series} />}
    </figure>
  );
}
