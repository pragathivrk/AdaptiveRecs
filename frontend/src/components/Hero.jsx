import GradientASCII from './gradient-ascii/GradientASCII.jsx';
import StaggeredText from './standins/StaggeredText.jsx';

// Defined once so the component does not see a new array on every render.
const SKY = ['#4f8ff7', '#e8f0ff', '#b4d0ff', '#7cb4fb'];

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

      <div className="shell flex min-h-[min(52rem,calc(100svh-4rem))] flex-col items-center justify-end pt-36 pb-12 text-center sm:pb-16">
        <p className="mb-5 rounded-full border border-blue/15 bg-paper/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-blue-deep shadow-sm backdrop-blur">
          KuaiRand-1K <span className="mx-2 text-rule">/</span> Hadoop HDFS + Spark
        </p>
        <StaggeredText
          as="h1"
          text="Recommendations that notice when your taste moves on"
          className="max-w-[17ch] text-[clamp(2rem,1rem+5.4vw,4.6rem)] leading-[0.99] font-[650] tracking-[-0.038em]"
        />
        <p className="mt-6 max-w-[36rem] text-lg leading-relaxed text-slate">
          A Hadoop and Spark recommender that lets old viewing fade, then tests whether that ranks videos better than
          counting everything equally.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a
            href="#results"
            className="rounded-full bg-ink px-6 py-3 font-medium text-paper transition-colors hover:bg-blue-deep"
          >
            See the results
          </a>
          <a
            href="#scoring"
            className="rounded-full border border-rule bg-paper px-6 py-3 font-medium transition-colors hover:border-ink"
          >
            Score a view
          </a>
        </div>

        <div className="mt-12 w-full max-w-3xl rounded-3xl border border-rule/80 bg-paper/80 p-4 shadow-[0_18px_50px_-38px_rgb(16_26_51/0.42)] backdrop-blur sm:p-5">
          <p className="mb-3 text-left text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-slate">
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
