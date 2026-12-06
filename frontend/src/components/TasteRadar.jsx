import { useEffect, useMemo, useRef, useState } from 'react';

const SIZE = 280;
const CENTER = SIZE / 2;
const RADIUS = 88;

function point(index, count, radius) {
  const angle = -Math.PI / 2 + (index / count) * Math.PI * 2;
  return [CENTER + Math.cos(angle) * radius, CENTER + Math.sin(angle) * radius];
}

function polygon(values) {
  return values.map((value, index) => point(index, values.length, RADIUS * value).join(',')).join(' ');
}

function useMorphedValues(target) {
  const [values, setValues] = useState(target);
  const valuesRef = useRef(target);
  const targetRef = useRef(target);
  targetRef.current = target;
  const targetKey = target.join(',');

  useEffect(() => {
    const end = targetRef.current;
    const start = end.map((_, index) => valuesRef.current[index] ?? 0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      valuesRef.current = end;
      setValues(end);
      return undefined;
    }
    const began = performance.now();
    let frame;
    const animate = now => {
      const raw = Math.min(1, (now - began) / 520);
      const eased = 1 - (1 - raw) ** 3;
      const next = end.map((value, index) => start[index] + (value - start[index]) * eased);
      valuesRef.current = next;
      setValues(next);
      if (raw < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [targetKey]);

  return values;
}

export default function TasteRadar({ profile, userId, bias, isSample }) {
  const [focusedTag, setFocusedTag] = useState(null);
  const axes = useMemo(() => [...profile].sort((a, b) => b.score - a.score).slice(0, 6), [profile]);
  const max = Math.max(...axes.map(row => row.score), 0.000001);
  const target = axes.map(row => {
    const base = Math.max(0.12, Math.min(0.88, row.score / max));
    const focus = row.tag === focusedTag ? 0.08 + (bias / 100) * 0.2 : 0;
    return Math.min(1, Math.max(0.12, base + focus));
  });
  const values = useMorphedValues(target);
  const count = Math.max(axes.length, 3);

  return (
    <section className="glass-panel overflow-hidden rounded-[1.75rem] p-5 sm:p-7" aria-labelledby="taste-radar-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-blue">PROFILE VECTOR / BATCH</p>
          <h2 id="taste-radar-title" className="mt-2 font-display text-xl font-semibold tracking-tight sm:text-2xl">Taste vector</h2>
        </div>
        <span className="rounded-full border border-blue/30 bg-blue/10 px-3 py-1 font-mono text-xs text-blue">USER {userId ?? '—'}</span>
      </div>

      {axes.length ? (
        <>
          <div className="mx-auto mt-3 w-full max-w-[22rem]">
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="block w-full overflow-visible" role="img" aria-label={`Interest radar for user ${userId}, based on the exported profile.`}>
              {[0.33, 0.66, 1].map(level => (
                <polygon key={level} points={polygon(Array(count).fill(level))} fill="none" stroke="rgba(0,240,255,0.13)" strokeWidth="1" />
              ))}
              {Array.from({ length: count }, (_, index) => {
                const [x, y] = point(index, count, RADIUS);
                return <line key={index} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="rgba(0,240,255,0.12)" strokeWidth="1" />;
              })}
              <polygon className="radar-fill" points={polygon(values)} fill="rgba(0,240,255,0.14)" stroke="#00f0ff" strokeWidth="2.5" strokeLinejoin="round" />
              {axes.map((row, index) => {
                const [x, y] = point(index, count, RADIUS * values[index]);
                return <circle key={row.tag} cx={x} cy={y} r="4.5" fill="#07070b" stroke="#00f0ff" strokeWidth="2" />;
              })}
              {axes.map((row, index) => {
                const [x, y] = point(index, count, RADIUS + 21);
                const label = String(row.tag).length > 9 ? `${String(row.tag).slice(0, 8)}…` : row.tag;
                return <text key={row.tag} x={x} y={y} dominantBaseline="middle" textAnchor="middle" fill="#a5a9bc" fontSize="9" fontFamily="var(--font-mono)">{label}</text>;
              })}
            </svg>
          </div>
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            {axes.map(row => {
              const active = focusedTag === row.tag;
              return (
                <button
                  key={row.tag}
                  type="button"
                  aria-pressed={active}
                  title={`Preview emphasis for ${row.tag}`}
                  onClick={() => setFocusedTag(active ? null : row.tag)}
                  className={`rounded-full border px-3 py-1.5 font-mono text-[0.68rem] transition-all ${active ? 'border-blue bg-blue/15 text-blue shadow-[0_0_16px_rgba(0,240,255,0.14)]' : 'border-rule bg-white/[0.02] text-slate hover:border-blue/50 hover:text-ink'}`}
                >
                  {row.tag}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="mt-6 grid h-64 place-items-center rounded-2xl border border-dashed border-rule text-sm text-slate" role="status">
          Profile signals are unavailable.
        </div>
      )}

      <p className="mt-4 flex items-center justify-between gap-3 border-t border-rule pt-4 text-xs text-slate">
        <span>{isSample ? 'Sample profile' : 'Exported profile'} · tag emphasis is a local preview</span>
        <span className="font-mono text-blue">{focusedTag ? 'VECTOR SHIFTED' : 'VECTOR READY'}</span>
      </p>
    </section>
  );
}
