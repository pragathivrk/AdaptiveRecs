import { useLayoutEffect, useRef, useState } from 'react';
import { previewSignalGain, rankPreview, relativeMatch } from '../lib/preview.js';

const number = value => new Intl.NumberFormat().format(value);
const clamp = value => Math.max(0, Math.min(100, value));

function Sparkline({ values }) {
  const points = values.map((value, index) => {
    const x = 3 + (index / Math.max(1, values.length - 1)) * 106;
    const y = 23 - (clamp(value) / 100) * 19;
    return `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 112 28" className="h-7 w-28 overflow-visible" aria-hidden="true">
      <path d={`${points} L109 27 L3 27 Z`} fill="rgba(0,240,255,0.1)" />
      <path d={points} fill="none" stroke="#00f0ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="109" cy={23 - (clamp(values.at(-1) ?? 0) / 100) * 19} r="2.4" fill="#8a2be2" />
    </svg>
  );
}

function VideoArt({ videoId, index }) {
  const hue = (Math.abs(videoId * 37 + index * 59) % 300) + 25;
  return (
    <div
      className="video-art relative h-32 overflow-hidden rounded-2xl border border-white/10"
      style={{ '--art-hue': `${hue}deg` }}
      aria-hidden="true"
    >
      <span className="absolute -left-7 top-4 size-28 rounded-full blur-[1px]" style={{ background: `hsl(${hue}deg 94% 62% / 0.8)` }} />
      <span className="absolute -right-5 -bottom-12 size-36 rounded-full border-[1.2rem]" style={{ borderColor: `hsl(${(hue + 100) % 360}deg 90% 65% / 0.78)` }} />
      <span className="absolute left-[42%] top-[18%] h-[80%] w-[36%] rotate-[28deg] rounded-full" style={{ background: `hsl(${(hue + 190) % 360}deg 82% 50% / 0.7)` }} />
      <span className="absolute inset-0 bg-gradient-to-br from-black/0 via-black/5 to-black/45" />
      <span className="absolute bottom-3 left-3 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-white/75">Signal art {String(index + 1).padStart(2, '0')}</span>
      <span className="absolute right-3 bottom-3 grid size-8 place-items-center rounded-full border border-white/30 bg-black/20 text-white backdrop-blur">
        <span className="ml-0.5 size-0 border-y-[0.3rem] border-l-[0.42rem] border-y-transparent border-l-white" />
      </span>
    </div>
  );
}

export default function AdaptiveFeed({ items, isSample, bias, onSignal, onReset, resetKey }) {
  const [boosts, setBoosts] = useState({});
  const [dismissed, setDismissed] = useState(() => new Set());
  const [traces, setTraces] = useState({});
  const cardNodes = useRef(new Map());
  const previousPositions = useRef(null);
  const maxScore = Math.max(...items.map(item => item.score), 0.000001);
  const signalGain = previewSignalGain(bias);

  useLayoutEffect(() => {
    setBoosts({});
    setDismissed(new Set());
    setTraces({});
    previousPositions.current = null;
  }, [resetKey, items]);

  const ranked = rankPreview(items, boosts, dismissed, bias);
  const orderKey = ranked.map(item => item.videoId).join(',');

  useLayoutEffect(() => {
    const before = previousPositions.current;
    if (!before) return;
    cardNodes.current.forEach((node, id) => {
      const oldRect = before.get(id);
      if (!oldRect || !node.isConnected) return;
      const nextRect = node.getBoundingClientRect();
      const dx = oldRect.left - nextRect.left;
      const dy = oldRect.top - nextRect.top;
      if (Math.abs(dx) + Math.abs(dy) > 1) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        node.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 430, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
        );
      }
    });
    previousPositions.current = null;
  }, [orderKey]);

  const rememberPositions = () => {
    previousPositions.current = new Map(
      [...cardNodes.current.entries()].map(([id, node]) => [id, node.getBoundingClientRect()])
    );
  };

  const act = (item, action) => {
    rememberPositions();
    if (action === 'dismiss') {
      setDismissed(previous => new Set([...previous, item.videoId]));
    } else {
      const amount = action === 'more' ? 2 : 1;
      const nextBoost = (boosts[item.videoId] ?? 0) + amount;
      setBoosts(previous => ({ ...previous, [item.videoId]: nextBoost }));
      const nextMatch = relativeMatch(item.score + nextBoost * maxScore * signalGain, maxScore);
      setTraces(previous => {
        const line = previous[item.videoId] ?? [item.match, item.match, item.match, item.match];
        return { ...previous, [item.videoId]: [...line.slice(-5), nextMatch] };
      });
    }
    onSignal({ action, videoId: item.videoId, rank: item.rank, signalGain: action === 'dismiss' ? 0 : signalGain });
  };

  if (!items.length) {
    return <div className="glass-panel rounded-3xl p-8 text-slate" role="status">No recommendation rows for this user.</div>;
  }

  return (
    <section className="space-y-4" aria-labelledby="adaptive-feed-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-violet">RANKED CANDIDATES / TOP {items.length}</p>
          <h3 id="adaptive-feed-title" className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Adaptive feed</h3>
        </div>
        <button type="button" onClick={onReset} className="rounded-full border border-rule px-4 py-2 text-xs font-semibold text-slate transition-colors hover:border-cyan hover:text-cyan">
          Reset preview
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-violet/25 bg-violet/10 px-4 py-3 text-xs text-slate">
        <span><strong className="text-violet">Local feedback preview.</strong> These actions do not update the Spark model.</span>
        {isSample && <span className="shrink-0 rounded-full border border-amber/40 px-2.5 py-1 font-mono text-[0.6rem] uppercase text-amber">Sample rows</span>}
      </div>

      {ranked.length ? (
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {ranked.map((item, index) => {
            const sessionLine = traces[item.videoId] ?? [item.match, item.match, item.match, item.match];
            const shift = boosts[item.videoId] ?? 0;
            return (
              <article
                key={item.videoId}
                onPointerMove={event => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const x = (event.clientX - rect.left) / rect.width;
                  const y = (event.clientY - rect.top) / rect.height;
                  event.currentTarget.style.setProperty('--glow-x', `${x * 100}%`);
                  event.currentTarget.style.setProperty('--glow-y', `${y * 100}%`);
                  event.currentTarget.style.setProperty('--tilt-x', `${(0.5 - y) * 3}deg`);
                  event.currentTarget.style.setProperty('--tilt-y', `${(x - 0.5) * 3}deg`);
                }}
                onPointerLeave={event => {
                  event.currentTarget.style.setProperty('--glow-x', '50%');
                  event.currentTarget.style.setProperty('--glow-y', '50%');
                  event.currentTarget.style.setProperty('--tilt-x', '0deg');
                  event.currentTarget.style.setProperty('--tilt-y', '0deg');
                }}
                ref={node => {
                  if (node) cardNodes.current.set(item.videoId, node);
                  else cardNodes.current.delete(item.videoId);
                }}
                className="feed-card glass-panel min-w-0 rounded-[1.4rem] p-3.5"
                aria-label={`Video ${number(item.videoId)}, relative match ${item.match} percent`}
              >
                <VideoArt videoId={item.videoId} index={index} />
                <div className="mt-4 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-slate">PREVIEW RANK {String(index + 1).padStart(2, '0')} <span className="text-rule">/</span> BATCH #{String(item.rank).padStart(2, '0')}</p>
                    <h4 className="mt-1 truncate font-display text-lg font-semibold">Video {number(item.videoId)}</h4>
                  </div>
                  <span
                    className="shrink-0 rounded-full border border-cyan/35 bg-cyan/10 px-2.5 py-1 font-mono text-[0.65rem] font-semibold text-cyan"
                    title="Relative score scaled to the top item in this user's list; not a probability."
                  >
                    MATCH {Math.round(item.match)}%
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 border-y border-rule/80 py-2.5">
                  <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-slate">Session score trace</span>
                  <Sparkline values={sessionLine} />
                </div>
                <p className="mt-2 h-4 font-mono text-[0.6rem] text-violet" aria-live="polite">
                  {shift ? `Preview boost ×${shift} · batch score ${item.score.toFixed(3)}` : `Batch score ${item.score.toFixed(3)}`}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button type="button" onClick={() => act(item, 'boost')} className="feed-action">
                    <span aria-hidden="true">↑</span> Boost
                  </button>
                  <button type="button" onClick={() => act(item, 'dismiss')} className="feed-action hover:border-amber/50 hover:text-amber">
                    <span aria-hidden="true">×</span> Dismiss
                  </button>
                  <button type="button" title="More like this" aria-label={`More like video ${number(item.videoId)}`} onClick={() => act(item, 'more')} className="feed-action hover:border-violet/50 hover:text-violet">
                    <span aria-hidden="true">＋</span> More like
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-8 text-center" role="status">
          <p className="font-display text-xl font-semibold">Feed cleared</p>
          <p className="mt-2 text-sm text-slate">Reset the preview to restore the exported ranking.</p>
        </div>
      )}
      <p className="text-right font-mono text-[0.62rem] uppercase tracking-[0.12em] text-slate">Spark export scores remain unchanged</p>
    </section>
  );
}
