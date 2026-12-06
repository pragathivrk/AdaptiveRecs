import GradientASCII from './gradient-ascii/GradientASCII.jsx';
import StaggeredText from './standins/StaggeredText.jsx';

// Defined once so the component does not see a new array on every render.
const SKY = ['#6652df', '#fffdf8', '#b9afff', '#f2765b'];

function SignalArtwork() {
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[32rem]">
      <div className="signal-card-left absolute left-[7%] top-[19%] h-[55%] w-[40%] -rotate-12 overflow-hidden rounded-[2rem] bg-amber shadow-2xl">
        <div className="absolute -left-[18%] top-[8%] size-[88%] rounded-full border-[1.5rem] border-paper/80" />
        <div className="absolute -bottom-[22%] -right-[10%] size-[70%] rounded-full bg-ink/90" />
      </div>
      <div className="signal-card-right absolute right-[4%] top-[8%] h-[54%] w-[38%] rotate-12 overflow-hidden rounded-[2rem] bg-blue-wash shadow-xl">
        <div className="absolute -right-[17%] -top-[15%] size-[95%] rounded-full bg-blue" />
        <div className="absolute -bottom-[28%] -left-[8%] size-[80%] rounded-full border-[1.25rem] border-amber" />
      </div>
      <div className="signal-card-main absolute bottom-[5%] left-[20%] z-10 h-[66%] w-[62%] rotate-3 overflow-hidden rounded-[2rem] border-[0.55rem] border-paper bg-ink shadow-[0_30px_70px_-25px_rgb(33_27_50/0.55)] sm:rounded-[2.5rem] sm:border-[0.7rem]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_28%,#ffb57c_0%,#f2765b_19%,transparent_20%),linear-gradient(155deg,#8068f2_0%,#5140c4_48%,#211b32_49%,#211b32_100%)]" />
        <div className="absolute -bottom-[23%] -left-[14%] size-[88%] rounded-full bg-[#17152b]" />
        <div className="absolute -bottom-[36%] -right-[21%] size-[90%] rounded-full bg-[#7460de]" />
        <div className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/45 bg-white/20 backdrop-blur-sm">
          <span className="ml-1 size-0 border-y-[0.45rem] border-l-[0.65rem] border-y-transparent border-l-white" />
        </div>
      </div>
      <div className="absolute bottom-[11%] right-[7%] z-20 grid size-16 place-items-center rounded-[1.35rem] border border-white/80 bg-paper text-blue shadow-xl sm:size-[4.5rem]">
        <svg viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M5 23V9m7 14V5m7 18V12m7 11V8" />
        </svg>
      </div>
      <span className="absolute left-[13%] top-[9%] size-4 rounded-full bg-signal shadow-[0_0_0_8px_rgb(89_138_72/0.12)]" />
    </div>
  );
}

export default function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <GradientASCII
          colors={SKY}
          shape="horizon"
          characters=" =+xX0S8#@"
          cellSize={18}
          density={0.8}
          lightMode
          fontFamily="'Geist Mono Variable', ui-monospace, monospace"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[78%] bg-[radial-gradient(130%_100%_at_50%_100%,var(--color-paper)_62%,transparent_100%)] sm:bg-[radial-gradient(62%_100%_at_50%_100%,var(--color-paper)_62%,transparent_100%)]" />
      </div>

      <div className="shell grid min-h-[min(52rem,calc(100svh-4rem))] items-center gap-4 pt-24 pb-10 sm:gap-8 sm:pt-28 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        <div className="relative z-10 py-6">
          <p className="mb-6 inline-flex rounded-full border border-blue/20 bg-paper/85 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-blue-deep shadow-sm backdrop-blur">
            KuaiRand-1K <span className="mx-2 text-rule">/</span> Hadoop HDFS + Spark
          </p>
          <StaggeredText
            as="h1"
            text="Your next favorite should fit who you are now"
            className="max-w-[13ch] text-[clamp(2.8rem,1.5rem+5.8vw,5.7rem)] leading-[0.9] font-[720] tracking-[-0.06em]"
          />
          <p className="mt-6 max-w-[32rem] text-lg leading-relaxed text-slate">
            A Spark recommender that lets older views fade and tests how that changes video rankings.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#results" className="rounded-full bg-ink px-6 py-3 font-semibold text-paper shadow-lg shadow-ink/15 transition-all hover:-translate-y-0.5 hover:bg-blue-deep">
              See the results <span className="ml-1" aria-hidden="true">↗</span>
            </a>
            <a href="#scoring" className="rounded-full border border-rule bg-paper/85 px-6 py-3 font-semibold transition-all hover:-translate-y-0.5 hover:border-blue hover:text-blue-deep">
              Try the scoring
            </a>
          </div>
        </div>
        <SignalArtwork />

        <div className="w-full rounded-[1.75rem] border border-rule/80 bg-paper/85 p-4 shadow-[0_20px_65px_-40px_rgb(47_35_83/0.32)] backdrop-blur sm:p-6 lg:col-span-2">
          <p className="mb-3 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-blue-deep">
            Verified pipeline snapshot
          </p>
          <dl className="grid grid-cols-3 divide-x divide-rule text-left">
            {[
              { value: '1,000', label: 'users', detail: 'All profiles in KuaiRand-1K' },
              { value: '4.37M', label: 'unique videos', detail: '4,369,953 video IDs' },
              { value: '11.71M', label: 'interactions', detail: '11,713,045 cleaned rows' }
            ].map(item => (
              <div key={item.label} className="px-3 sm:px-6">
                <dt className="text-xs text-slate sm:text-sm">{item.label}</dt>
                <dd className="mt-1 font-display text-xl font-semibold tracking-tight tabular-nums sm:text-3xl">{item.value}</dd>
                <dd className="mt-1 hidden text-xs text-slate/80 md:block">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
