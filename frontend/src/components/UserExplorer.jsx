import { useMemo, useState } from 'react';
import Status, { SampleNote } from './Status.jsx';
import { useInterests, useRecommendations } from '../data/load.js';
import { RECOMMENDATION_USER, topInterests } from '../data/transform.js';

const RANKINGS = [
  { key: 'score', label: 'Interest score' },
  { key: 'interactions', label: 'Views' }
];

const views = count => `${count} ${count === 1 ? 'view' : 'views'}`;

function Bar({ value, max }) {
  const width = max > 0 ? (Math.max(0, value) / max) * 100 : 0;
  return (
    <span className="block h-2.5">
      <span className="block h-full rounded-r-[4px] bg-blue" style={{ width: `${width}%` }} />
    </span>
  );
}

function Interests({ byUser, userId, ranking }) {
  const rows = topInterests(byUser, userId, ranking);
  const max = Math.max(...rows.map(row => row[ranking]), 0);
  return (
    <ul className="mt-5">
      {rows.map(row => {
        const detail = `Score ${row.score.toFixed(3)} from ${views(row.interactions)}`;
        return (
          <li
            key={row.tag}
            tabIndex={0}
            aria-label={`Tag ${row.tag}: ${detail}`}
            className="group relative grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-3 rounded-lg px-2 py-2 hover:bg-mist focus-visible:bg-mist"
          >
            <span className="text-[0.9375rem]">Tag {row.tag}</span>
            <Bar value={row[ranking]} max={max} />
            <span className="text-right text-sm tabular-nums">
              {ranking === 'score' ? row.score.toFixed(3) : row.interactions}
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2 bottom-full z-10 hidden rounded-lg bg-ink px-3 py-1.5 text-xs whitespace-nowrap text-paper group-hover:block group-focus:block"
            >
              {detail}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Recommendations({ items }) {
  const max = Math.max(...items.map(item => item.score), 0);
  return (
    <ol className="mt-5">
      {items.map((item, i) => (
        <li
          key={item.videoId}
          className="grid grid-cols-[1.75rem_7rem_1fr_3.5rem] items-center gap-3 rounded-lg px-2 py-2 hover:bg-mist"
        >
          <span className="text-sm text-slate tabular-nums">{i + 1}</span>
          <span className="truncate text-[0.9375rem]">Video {item.videoId}</span>
          <Bar value={item.score} max={max} />
          <span className="text-right text-sm tabular-nums">{item.score.toFixed(3)}</span>
        </li>
      ))}
    </ol>
  );
}

function Explorer({ interests, recommendations }) {
  const { byUser } = interests;
  const users = useMemo(() => [...byUser.keys()].sort((a, b) => a - b), [byUser]);
  const [userId, setUserId] = useState(() => (byUser.has(RECOMMENDATION_USER) ? RECOMMENDATION_USER : users[0]));
  const [ranking, setRanking] = useState('score');
  const index = users.indexOf(userId);
  const step = 'rounded-full border border-rule px-4 py-2 hover:border-ink disabled:opacity-40 disabled:hover:border-rule';

  if (!users.length) {
    return <p className="mt-10 text-slate">interests.csv has no rows. Run the pipeline export again.</p>;
  }

  return (
    <>
      <div className="mt-10 flex flex-wrap items-end justify-between gap-6 border-b border-rule pb-6">
        <div>
          <label htmlFor="viewer-select" className="block text-sm text-slate">
            Viewer
          </label>
          <div className="mt-2 flex gap-2">
            <button type="button" className={step} disabled={index <= 0} onClick={() => setUserId(users[index - 1])}>
              Previous
            </button>
            <select
              id="viewer-select"
              value={userId}
              onChange={event => setUserId(Number(event.target.value))}
              className="min-w-32 rounded-full border border-rule bg-paper px-4 py-2 font-medium tabular-nums"
            >
              {users.map(id => (
                <option key={id} value={id}>
                  User {id}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={step}
              disabled={index >= users.length - 1}
              onClick={() => setUserId(users[index + 1])}
            >
              Next
            </button>
          </div>
        </div>
        <fieldset>
          <legend className="text-sm text-slate">Rank interests by</legend>
          <div className="mt-2 inline-flex rounded-full bg-mist p-1">
            {RANKINGS.map(option => (
              <button
                key={option.key}
                type="button"
                aria-pressed={ranking === option.key}
                onClick={() => setRanking(option.key)}
                className={`rounded-full px-4 py-1.5 text-[0.9375rem] ${
                  ranking === option.key ? 'bg-paper font-medium shadow-sm' : 'text-slate'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-10 grid gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight">What user {userId} responds to</h3>
          {interests.isSample && (
            <div className="mt-4">
              <SampleNote file="interests.csv" />
            </div>
          )}
          <Interests byUser={byUser} userId={userId} ranking={ranking} />
        </div>

        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight">Top videos for user {RECOMMENDATION_USER}</h3>
          <Status resource={recommendations}>
            {data =>
              userId === RECOMMENDATION_USER ? (
                <>
                  {data.isSample && (
                    <div className="mt-4">
                      <SampleNote file="recommendations.csv" />
                    </div>
                  )}
                  <Recommendations items={data.items} />
                  <p className="mt-4 text-sm leading-relaxed text-slate">
                    Unwatched videos, ranked by the sum of this user’s scores for their tags. These scores average
                    engagement × recency weight, a slightly different formula from the one evaluated above.
                  </p>
                </>
              ) : (
                <div className="mt-5 rounded-2xl bg-mist px-6 py-8">
                  <p className="leading-relaxed">
                    The pipeline exports recommendations for user {RECOMMENDATION_USER} only, so there is no list for
                    user {userId} yet.
                  </p>
                  {byUser.has(RECOMMENDATION_USER) && (
                    <button
                      type="button"
                      onClick={() => setUserId(RECOMMENDATION_USER)}
                      className="mt-5 rounded-full bg-ink px-5 py-2.5 font-medium text-paper hover:bg-blue-deep"
                    >
                      Show user {RECOMMENDATION_USER}
                    </button>
                  )}
                </div>
              )
            }
          </Status>
        </div>
      </div>
    </>
  );
}

export default function UserExplorer() {
  const interests = useInterests();
  const recommendations = useRecommendations();
  return (
    <section id="viewer" className="py-24 sm:py-32">
      <div className="shell">
        <h2 className="section-title">One viewer, up close</h2>
        <p className="section-lede mt-5">
          A profile is a set of video tags, each with a score. The videos recommended are the unwatched ones whose tags
          add up highest.
        </p>
        <Status resource={interests}>
          {data => <Explorer interests={data} recommendations={recommendations} />}
        </Status>
      </div>
    </section>
  );
}
