// Stand-in for React Bits Pro "Terminal Replay". Original code, see ./README.md.
import { useEffect, useMemo, useRef, useState } from 'react';
import { prefersReducedMotion, useInView } from '../../lib/useInView.js';

const TYPE_MS = 18;
const LINE_MS = 260;

const TONES = {
  success: 'text-[#12713f]',
  muted: 'text-slate',
  strong: 'text-ink font-semibold'
};

/**
 * Plays back a list of { type: 'command' | 'output', text, tone } steps.
 * Give it a new `key` to start over with a different script.
 */
export default function TerminalReplay({ script, title = 'terminal', height = 360, className = '' }) {
  const [ref, inView] = useInView(0.35);
  const still = useMemo(prefersReducedMotion, []);
  const [position, setPosition] = useState(() => ({ step: still ? script.length : 0, char: 0 }));
  const [copied, setCopied] = useState(false);
  const done = position.step >= script.length;
  const screen = useRef(null);

  // Follow the newest line, the way a real terminal does.
  useEffect(() => {
    if (screen.current) screen.current.scrollTop = screen.current.scrollHeight;
  }, [position.step]);

  useEffect(() => {
    if (!inView || done) return undefined;
    const current = script[position.step];
    const typing = current.type === 'command' && position.char < current.text.length;
    const timer = setTimeout(
      () =>
        setPosition(({ step, char }) =>
          typing ? { step, char: char + 1 } : { step: step + 1, char: 0 }
        ),
      typing ? TYPE_MS : LINE_MS
    );
    return () => clearTimeout(timer);
  }, [inView, done, position, script]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () => {
    const commands = script.filter(step => step.type === 'command').map(step => step.text);
    navigator.clipboard?.writeText(commands.join('\n')).then(
      () => setCopied(true),
      () => {}
    );
  };

  const visible = script.slice(0, position.step + (done ? 0 : 1));

  return (
    <figure
      ref={ref}
      className={`overflow-hidden rounded-2xl border border-rule bg-paper shadow-[0_24px_60px_-32px_rgb(16_26_51/0.28)] ${className}`}
    >
      <figcaption className="flex items-center gap-3 border-b border-rule bg-mist px-4 py-2.5 text-sm">
        <span className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2].map(i => (
            <span key={i} className="size-2.5 rounded-full bg-rule" />
          ))}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium text-slate">{title}</span>
        <button type="button" onClick={copy} className="rounded-md px-2 py-1 text-slate hover:bg-paper hover:text-ink">
          {copied ? (
            'Copied'
          ) : (
            <>
              Copy<span className="hidden sm:inline"> commands</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => setPosition(done ? { step: 0, char: 0 } : { step: script.length, char: 0 })}
          className="rounded-md px-2 py-1 text-slate hover:bg-paper hover:text-ink"
        >
          {done ? 'Replay' : 'Skip'}
        </button>
      </figcaption>
      <pre
        ref={screen}
        className="overflow-auto px-5 py-4 font-mono text-[12.5px] leading-[1.9] whitespace-pre-wrap"
        style={{ height }}
        tabIndex={0}
      >
        {visible.map((step, i) => {
          const active = !done && i === position.step;
          if (step.type === 'command') {
            return (
              <div key={i} className="mt-2 flex gap-2 first:mt-0">
                <span className="text-blue select-none">$</span>
                <span className="min-w-0 break-words">
                  {active ? step.text.slice(0, position.char) : step.text}
                  {active && <span className="ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-blue" />}
                </span>
              </div>
            );
          }
          return active ? null : (
            <div key={i} className={`pl-4 ${TONES[step.tone] ?? TONES.muted}`}>
              {step.text}
            </div>
          );
        })}
      </pre>
    </figure>
  );
}
