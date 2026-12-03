import { VERDICTS, standing } from '../lib/standing.js';

const BUILT = [
  'Engagement score from completion, likes, shares, comments, long views and dislikes',
  'Interest decay that gives recent views more weight',
  'Interest profiles built from video tags',
  'Precision, recall and NDCG over the top ten',
  'Batch Spark jobs over data in Hadoop'
];

const PROPOSED = [
  'A trained ranking model, such as logistic regression or XGBoost',
  'Richer video features, such as TF-IDF or embeddings',
  'Skips as a negative signal',
  'Profiles that update as people watch',
  'Watch time, completion rate and skip rate as outcomes',
  'A test of whether differences are significant'
];

function List({ title, items, dot }) {
  return (
    <div>
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <ul className="mt-4 divide-y divide-rule border-t border-rule">
        {items.map(item => (
          <li key={item} className="flex gap-3 py-3 leading-relaxed">
            <span className={`mt-2.5 size-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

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
                  {verdict.detail} The machine-learning version has not been built yet.{' '}
                  <a href="#results" className="font-medium text-blue-deep underline underline-offset-4">
                    Read the numbers
                  </a>
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-20 grid gap-12 md:grid-cols-2 lg:gap-20">
          <List title="Built today" items={BUILT} dot="bg-blue" />
          <List title="Still proposed" items={PROPOSED} dot="border border-slate" />
        </div>
      </div>
    </section>
  );
}
