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

      <div className="shell flex min-h-[min(46rem,calc(100svh-4rem))] flex-col items-center justify-end pt-44 pb-16 text-center sm:pb-20">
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
      </div>
    </section>
  );
}
