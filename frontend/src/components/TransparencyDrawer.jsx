import { useState } from 'react';

function eventLabel(event) {
  if (event.action === 'dismiss') return `Video ${new Intl.NumberFormat().format(event.videoId)} dismissed`;
  const action = event.action === 'more' ? 'More like this' : 'Boost';
  return `${action} · Video ${new Intl.NumberFormat().format(event.videoId)}`;
}

export default function TransparencyDrawer({ bias, onBiasChange, events, latency, onReset }) {
  const [open, setOpen] = useState(true);

  return (
    <aside className="glass-panel overflow-hidden rounded-[1.5rem]" aria-labelledby="telemetry-title">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        aria-controls="telemetry-content"
        className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left"
      >
        <span>
          <span className="block font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-cyan">LOCAL PREVIEW / TELEMETRY</span>
          <span id="telemetry-title" className="mt-1 block font-display text-xl font-semibold">Transparency</span>
        </span>
        <span className={`grid size-9 place-items-center rounded-full border border-rule text-cyan transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true">⌄</span>
      </button>

      {open && (
        <div id="telemetry-content" className="space-y-6 border-t border-rule px-5 py-5">
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-semibold">Explore / exploit</h3>
              <output className="font-mono text-xs text-cyan">{bias}% exploit</output>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={bias}
              onChange={event => onBiasChange(Number(event.target.value))}
              aria-label="Local preview balance between exploration and exploitation"
              aria-valuetext={`${bias}% exploitation preview`}
              className="telemetry-range mt-4 w-full"
              style={{ '--fill': `${bias}%` }}
            />
            <div className="mt-1 flex justify-between font-mono text-[0.58rem] uppercase tracking-[0.1em] text-slate">
              <span>Explore</span><span>Exploit</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate">Adjusts only the local feedback preview; it does not call or update the model.</p>
          </section>

          <section className="border-t border-rule pt-5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold">Recent weight shifts</h3>
              <span className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-violet">Preview only</span>
            </div>
            {events.length ? (
              <ol className="mt-3 space-y-2">
                {events.slice(0, 5).map(event => (
                  <li key={event.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.025] px-3 py-2.5 text-xs">
                    <span className="min-w-0 truncate text-slate">{eventLabel(event)}</span>
                    <span className={`shrink-0 font-mono ${event.action === 'dismiss' ? 'text-amber' : 'text-cyan'}`}>
                      {event.action === 'dismiss' ? 'removed' : `+${(event.signalGain * (event.action === 'more' ? 2 : 1)).toFixed(2)}×`}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 rounded-xl border border-dashed border-rule px-3 py-4 text-xs text-slate">No session feedback yet.</p>
            )}
          </section>

          <section className="flex items-center justify-between gap-4 border-t border-rule pt-5">
            <div>
              <h3 className="text-sm font-semibold">UI response</h3>
              <p className="mt-1 text-[0.68rem] text-slate">Local frame · no model request</p>
            </div>
            <output className="font-mono text-2xl font-semibold tabular-nums text-cyan">{latency === null ? '—' : `${latency}`}<span className="ml-1 text-xs">ms</span></output>
          </section>

          <button type="button" onClick={onReset} className="w-full rounded-xl border border-violet/30 bg-violet/10 px-4 py-2.5 text-xs font-semibold text-violet transition-colors hover:bg-violet/15">
            Reset session preview
          </button>
        </div>
      )}
    </aside>
  );
}
