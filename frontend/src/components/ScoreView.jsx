import { useState } from 'react';
import { COMPLETION_WEIGHT, HALF_LIFE_DAYS, SIGNALS, engagementScore, recencyWeight } from '../lib/scoring.js';

const MAX_DAYS = 35;

const x = days => (days / MAX_DAYS) * 100;
const y = weight => (1 - weight) * 100;

const CURVE = Array.from({ length: MAX_DAYS * 2 + 1 }, (_, i) => {
  const days = i / 2;
  return `${i ? 'L' : 'M'}${x(days).toFixed(2)} ${y(recencyWeight(days)).toFixed(2)}`;
}).join(' ');

function Slider({ id, label, value, readout, max, onChange }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span className="text-right text-slate tabular-nums">{readout}</span>
      </div>
      <input
        id={id}
        type="range"
        className="range mt-2"
        min={0}
        max={max}
        value={value}
        aria-valuetext={readout}
        onChange={event => onChange(Number(event.target.value))}
        style={{ '--fill': `${(value / max) * 100}%` }}
      />
    </div>
  );
}

function DecayCurve({ days, weight }) {
  return (
    <figure>
      <figcaption className="text-[0.9375rem] text-slate">
        Weight a view carries as it ages. It halves about every {Math.round(HALF_LIFE_DAYS)} days.
      </figcaption>
      <div className="relative mt-5 ml-8 h-52">
        {[1, 0.5, 0].map(tick => (
          <div key={tick} className="absolute inset-x-0 border-t border-rule" style={{ top: `${y(tick)}%` }}>
            <span className="absolute right-full -translate-y-1/2 pr-2.5 text-xs text-slate tabular-nums">{tick}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          role="img"
          aria-label={`A view ${days} days old carries a weight of ${weight.toFixed(2)}.`}
        >
          <path d={`${CURVE} L100 100 L0 100 Z`} className="fill-blue-wash" opacity="0.7" />
          <path d={CURVE} fill="none" className="stroke-blue" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <line
            x1={x(days)}
            x2={x(days)}
            y1={y(weight)}
            y2="100"
            className="stroke-blue"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-paper bg-blue shadow-[0_0_0_1px_var(--color-blue)]"
          style={{ left: `${x(days)}%`, top: `${y(weight)}%` }}
        />
      </div>
      <div className="mt-2 ml-8 flex justify-between text-xs text-slate">
        <span>Today</span>
        <span>{MAX_DAYS} days ago</span>
      </div>
    </figure>
  );
}

function Term({ label, value, strong }) {
  return (
    <div className={`flex flex-col-reverse justify-end gap-1 ${strong ? 'text-blue-deep' : ''}`}>
      <dt className="text-sm leading-snug text-slate">{label}</dt>
      <dd className="font-display text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{value}</dd>
    </div>
  );
}

function Operator({ children }) {
  return (
    <span className="pt-1 text-2xl text-slate" aria-hidden="true">
      {children}
    </span>
  );
}

export default function ScoreView() {
  const [watched, setWatched] = useState(85);
  const [days, setDays] = useState(14);
  const [flags, setFlags] = useState({ like: true, longView: true });

  const engagement = engagementScore({ completion: watched / 100, ...flags });
  const weight = recencyWeight(days);

  return (
    <section id="scoring" className="py-24 sm:py-32">
      <div className="shell">
        <h2 className="section-title max-w-[20ch]">One view, scored the way the pipeline scores it</h2>
        <p className="section-lede mt-5">
          How much someone watched and how they reacted make an engagement score. The adaptive side then shrinks that
          score as the view gets older. Move the controls to see both.
        </p>

        <div className="mt-14 grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div className="space-y-9">
            <Slider
              id="watched"
              label="Share of the video watched"
              max={100}
              value={watched}
              readout={`${watched}%, adds ${((watched / 100) * COMPLETION_WEIGHT).toFixed(2)}`}
              onChange={setWatched}
            />
            <fieldset>
              <legend className="font-medium">What else happened</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {SIGNALS.map(signal => {
                  const on = Boolean(flags[signal.key]);
                  const negative = signal.weight < 0;
                  const active = negative ? 'border-amber bg-amber-wash' : 'border-blue bg-blue-wash';
                  return (
                    <button
                      key={signal.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setFlags(current => ({ ...current, [signal.key]: !on }))}
                      className={`rounded-full border px-4 py-2 text-[0.9375rem] transition-colors ${
                        on ? active : 'border-rule text-slate hover:border-slate'
                      }`}
                    >
                      {signal.label}
                      <span className="ml-2 tabular-nums opacity-70">
                        {negative ? '−' : '+'}
                        {Math.abs(signal.weight).toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <Slider
              id="age"
              label="When it was watched"
              max={MAX_DAYS}
              value={days}
              readout={days === 0 ? 'Today' : `${days} ${days === 1 ? 'day' : 'days'} ago`}
              onChange={setDays}
            />
          </div>

          <div>
            <DecayCurve days={days} weight={weight} />
            <dl className="mt-9 grid grid-cols-[1fr_auto_1fr_auto_1fr] items-start gap-2 border-t border-rule pt-7 sm:gap-4">
              <Term label="Engagement score, at any age" value={engagement.toFixed(2)} />
              <Operator>×</Operator>
              <Term label="Recency weight" value={weight.toFixed(2)} />
              <Operator>=</Operator>
              <Term label="Adaptive score" value={(engagement * weight).toFixed(2)} strong />
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
