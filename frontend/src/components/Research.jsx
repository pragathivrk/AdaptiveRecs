import { VERDICTS, standing } from '../lib/standing.js';

export default function Research({ scores }) {
  const verdict = scores.status === 'ready' ? VERDICTS[standing(scores.data)] : null;

  return (
    <section id="research" className="border-t border-rule py-24 sm:py-32">
      <div className="shell">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <h2 className="section-title">Taste changes. Watch history doesn’t forget.</h2>
            <p className="section-lede mt-5">
              A recommender that leans on everything you have ever watched can keep serving the old thing after your
              interests move on. The result is repetition, more skipping and less reason to stay.
            </p>
          </div>

          <div className="lg:pt-2">
            <blockquote className="border-l-2 border-blue pl-6 font-display text-xl leading-snug font-medium tracking-tight sm:text-2xl">
              An adaptive machine-learning recommendation system incorporating recent user behaviour, positive and
              negative feedback, and interest decay will provide more relevant recommendations than a conventional
              content-similarity-based recommendation system.
            </blockquote>
            <p className="mt-4 pl-6 text-sm text-slate">The project’s research hypothesis</p>
            {verdict && (
              <div className="mt-8 rounded-2xl bg-amber-wash px-6 py-5">
                <p className="font-semibold">{verdict.short}</p>
                <p className="mt-1.5 leading-relaxed text-slate">
                  {verdict.detail} This verdict describes the traditional and recency-weighted tag-profile baselines; the ML ranker is reported separately.{' '}
                  <a href="#results" className="font-medium text-blue-deep underline underline-offset-4">
                    Read the numbers
                  </a>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
