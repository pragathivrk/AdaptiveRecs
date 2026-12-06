// Stand-in for React Bits Pro "ASCII Stream". Original code, see ./README.md.
import { useEffect, useRef } from 'react';
import { prefersReducedMotion, useInView } from '../../lib/useInView.js';

const STEP = 13;

const smooth = (from, to, value) => {
  const k = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

// Wide on the left, narrowing on the right, where only every third stream carries on:
// many views in, a few picks out.
function pointOn(t, lane, width, height, time) {
  const spread = (lane - 0.5) * height * 0.9;
  const squeeze = 1 - 0.62 * smooth(0, 1, t);
  const wave = Math.sin(t * 6 + lane * 9 + time * 0.5) * height * 0.035 * (1 - t);
  return [t * width, height / 2 + spread * squeeze + wave];
}

const scatter = n => Math.abs(Math.imul(n, 2654435761) >> 8);

export default function AsciiStream({ characters = '0123456789', streams = 11, speed = 0.035, className = '' }) {
  const canvasRef = useRef(null);
  const [wrapRef, inView] = useInView(0.05);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    const still = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let frame = 0;

    const draw = now => {
      const time = still ? 0 : now / 1000;
      context.clearRect(0, 0, width, height);
      context.font = '500 12px "JetBrains Mono Variable", ui-monospace, monospace';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      const count = Math.ceil(width / STEP);
      for (let s = 0; s < streams; s++) {
        const lane = s / (streams - 1);
        const drift = time * speed * (0.7 + ((s * 7) % 5) * 0.15);
        for (let i = 0; i < count; i++) {
          const t = (i / count + drift) % 1;
          const [x, y] = pointOn(t, lane, width, height, time);
          const pulse = Math.max(0, Math.sin((t - time * 0.12 - s * 0.37) * Math.PI * 4)) ** 8;
          const kept = s % 3 === 2;
          const edge = Math.min(1, t * 6, (1 - t) * 14);
          context.globalAlpha = edge * (0.22 + 0.3 * t + 0.48 * pulse) * (kept ? 1 : 1 - smooth(0.4, 0.76, t));
          context.fillStyle = pulse > 0.35 || (kept && t > 0.6) ? '#2f6be0' : '#6d7a96';
          context.fillText(characters[scatter(i + s * 131 + 1) % characters.length], x, y);
        }
      }
      context.globalAlpha = 1;
      if (!still && inView) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      cancelAnimationFrame(frame);
      draw(performance.now());
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [characters, streams, speed, inView]);

  return (
    <div ref={wrapRef} className={className} aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
