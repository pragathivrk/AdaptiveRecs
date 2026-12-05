import { useEffect, useMemo, useState } from 'react';
import Status, { SampleNote } from './Status.jsx';
import { useInterests, useRecommendations, useUsers } from '../data/load.js';
import { topInterests } from '../data/transform.js';

const RANKINGS = [
  { key: 'score', label: 'Interest score' },
  { key: 'interactions', label: 'Interactions' }
];

const number = value => new Intl.NumberFormat().format(value);
const views = count => `${number(count)} ${count === 1 ? 'interaction' : 'interactions'}`;

function Bar({ value, max }) {
  const width = max > 0 ? (Math.max(0, value) / max) * 100 : 0;
  return (
    <span className="block h-2.5 overflow-hidden rounded-full bg-mist">
      <span className="block h-full rounded-full bg-gradient-to-r from-blue to-blue-deep" style={{ width: `${width}%` }} />
    </span>
  );
}

function Interests({ byUser, userId, ranking, showAll, onToggleAll }) {
  const allRows = byUser.get(userId) ?? [];
  const rows = topInterests(byUser, userId, ranking, showAll ? Infinity : 10);
  const max = Math.max(...rows.map(row => row[ranking]), 0);

  return (
    <>
      <div className="mt-6 grid grid-cols-[3.25rem_4rem_minmax(3rem,1fr)_5rem] gap-3 px-3 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-slate">
        <span>Tag</span>
        <span>Score</span>
        <span>Bar: {ranking === 'score' ? 'score' : 'activity'}</span>
        <span className="text-right">Activity</span>
      </div>
      <ul className="mt-2 divide-y divide-rule/80">
        {rows.map(row => {
          const detail = `Tag ${row.tag}: interest score ${row.score.toFixed(3)} from ${views(row.interactions)}`;
          return (
            <li
              key={row.tag}
              tabIndex={0}
              aria-label={detail}
              className="grid grid-cols-[3.25rem_4rem_minmax(3rem,1fr)_5rem] items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-mist/70 focus-visible:bg-mist/70"
            >
              <span className="font-medium">{row.tag}</span>
              <span className="tabular-nums">{row.score.toFixed(3)}</span>
              <Bar value={row[ranking]} max={max} />
              <span className="text-right tabular-nums">{number(row.interactions)}</span>
            </li>
          );
        })}
      </ul>
      {allRows.length > 10 && (
        <button
          type="button"
          onClick={onToggleAll}
          aria-expanded={showAll}
          className="mt-4 rounded-full border border-rule px-4 py-2 text-sm font-medium transition-colors hover:border-ink"
        >
          {showAll ? 'Show top 10' : `Show all ${number(allRows.length)} tags`}
        </button>
      )}
    </>
  );
}

function Recommendations({ items }) {
  const max = Math.max(...items.map(item => item.score), 0);
  return (
    <ol className="mt-6 divide-y divide-rule/80">
      {items.map(item => (
        <li
          key={item.videoId}
          className="grid grid-cols-[2rem_6.5rem_minmax(3rem,1fr)_3.75rem] items-center gap-3 rounded-xl px-3 py-3 hover:bg-mist/70"
        >
          <span className="text-xs font-semibold tabular-nums text-slate">{String(item.rank).padStart(2, '0')}</span>
          <span className="truncate text-sm font-medium">Video {number(item.videoId)}</span>
          <Bar value={item.score} max={max} />
          <span className="text-right text-sm tabular-nums">{item.score.toFixed(3)}</span>
        </li>
      ))}
    </ol>
  );
}

function Stat({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-rule/80 bg-paper px-4 py-4 sm:px-5">
      <dt className="text-xs font-semibold uppercase tracking-[0.11em] text-slate">{label}</dt>
      <dd className="mt-2 font-display text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</dd>
      <dd className="mt-1 text-xs leading-relaxed text-slate">{note}</dd>
    </div>
  );
}

function Explorer({ userRecords }) {
  const users = useMemo(
    () => userRecords.filter(user => user.has_recommendations && user.has_interests).map(user => user.user_id),
    [userRecords]
  );
  const profileUserCount = userRecords.filter(user => user.has_interests).length;
  const [userId, setUserId] = useState(null);
  const [ranking, setRanking] = useState('score');
  const [showAllInterests, setShowAllInterests] = useState(false);
  const interests = useInterests(userId);
  const recommendations = useRecommendations(userId);
  const selectedIndex = users.indexOf(userId);
  const byUser = interests.status === 'ready' ? interests.data.byUser : new Map();
  const profile = byUser.get(userId) ?? [];
  const recommendationItems = recommendations.status === 'ready'
    ? recommendations.data.byUser.get(userId) ?? []
    : [];
  const totalTagInteractions = profile.reduce((total, row) => total + row.interactions, 0);
  const step = 'rounded-full border border-rule bg-paper px-4 py-2 text-sm font-medium transition-colors hover:border-ink disabled:opacity-40 disabled:hover:border-rule';

  useEffect(() => {
    if (!users.includes(userId)) setUserId(users[0] ?? null);
  }, [userId, users]);

  useEffect(() => setShowAllInterests(false), [userId]);

  if (!users.length) {
    return (
      <div className="mt-10 rounded-3xl border border-rule bg-paper p-8 text-slate shadow-sm" role="status">
        No recommendation profiles were exported. Run the recommendation and dashboard export steps again.
      </div>
    );
  }

  return (
    <>
      <div className="mt-10 rounded-3xl border border-rule bg-gradient-to-br from-blue-wash via-paper to-paper p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-deep">
              Recommendation cohort
            </p>
            <label htmlFor="viewer-select" className="mt-2 block font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Choose a user profile
            </label>
            <p className="mt-2 text-sm leading-relaxed text-slate">
              {users.length} users have recommendation lists and profiles; interest profiles are available for {number(profileUserCount)} users.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Previous user"
              className={step}
              disabled={selectedIndex <= 0}
              onClick={() => setUserId(users[selectedIndex - 1])}
            >
              ← Previous
            </button>
            <select
              id="viewer-select"
              value={userId ?? ''}
              onChange={event => setUserId(Number(event.target.value))}
              className="min-w-36 rounded-full border border-rule bg-paper px-4 py-2.5 text-sm font-semibold tabular-nums shadow-sm focus-visible:outline-2 focus-visible:outline-blue"
            >
              {users.map(id => (
                <option key={id} value={id}>User {id}</option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Next user"
              className={step}
              disabled={selectedIndex >= users.length - 1}
              onClick={() => setUserId(users[selectedIndex + 1])}
            >
              Next →
            </button>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          <Stat label="Interest tags" value={number(profile.length)} note="Rows in this user's profile" />
          <Stat label="Tag interactions" value={number(totalTagInteractions)} note="Summed across profile tags" />
          <Stat label="Top videos" value={recommendations.status === 'ready' ? number(recommendationItems.length) : '…'} note="Unwatched ranked recommendations" />
        </dl>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-b border-rule pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-xl font-semibold tracking-tight">Interest profile for user {userId}</h3>
          <p className="mt-1 text-sm text-slate">Every tag score and interaction count is available below.</p>
        </div>
        <fieldset>
          <legend className="sr-only">Sort interest tags</legend>
          <div className="inline-flex rounded-full border border-rule bg-paper p-1">
            {RANKINGS.map(option => (
              <button
                key={option.key}
                type="button"
                aria-pressed={ranking === option.key}
                onClick={() => setRanking(option.key)}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                  ranking === option.key ? 'bg-ink font-medium text-paper shadow-sm' : 'text-slate hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="min-w-0 rounded-3xl border border-rule bg-paper p-5 shadow-sm sm:p-7" aria-labelledby="interests-title">
          <Status resource={interests}>
            {interestData => (
              <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate">Profile signals</p>
              <h3 id="interests-title" className="mt-2 font-display text-xl font-semibold tracking-tight">Tags this user responds to</h3>
            </div>
            {interestData.isSample && <span className="rounded-full bg-amber-wash px-3 py-1 text-xs font-semibold text-amber">Sample</span>}
          </div>
          {interestData.isSample && (
            <div className="mt-4"><SampleNote file="interests.csv" /></div>
          )}
          <div className="overflow-x-auto">
            <div className="min-w-[24rem]">
              <Interests
                byUser={interestData.byUser}
                userId={userId}
                ranking={ranking}
                showAll={showAllInterests}
                onToggleAll={() => setShowAllInterests(value => !value)}
              />
            </div>
          </div>
              </>
            )}
          </Status>
        </section>

        <section className="min-w-0 rounded-3xl border border-rule bg-paper p-5 shadow-sm sm:p-7" aria-labelledby="recommendations-title">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate">Ranked next</p>
              <h3 id="recommendations-title" className="mt-2 font-display text-xl font-semibold tracking-tight">Recommendations for user {userId}</h3>
            </div>
            {recommendations.status === 'ready' && !recommendations.data.isSample && (
              <span className="rounded-full bg-blue-wash px-3 py-1 text-xs font-semibold text-blue-deep">Pipeline data</span>
            )}
          </div>
          <Status resource={recommendations}>
            {data => (
              <>
                {data.isSample && <div className="mt-4"><SampleNote file="recommendations.csv" /></div>}
                <div className="mt-6 grid grid-cols-[2rem_6.5rem_minmax(3rem,1fr)_3.75rem] gap-3 px-3 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-slate">
                  <span>Rank</span><span>Video ID</span><span>Relative score</span><span className="text-right">Score</span>
                </div>
                {recommendationItems.length ? (
                  <Recommendations items={recommendationItems} />
                ) : (
                  <p className="mt-5 rounded-2xl bg-mist p-5 text-sm leading-relaxed text-slate">
                    No recommendation rows were exported for this user.
                  </p>
                )}
                <p className="mt-5 rounded-2xl bg-mist/80 px-4 py-3 text-sm leading-relaxed text-slate">
                  Each tag profile is a normalized recency-weighted mean of this user's engagement scores. Video scores
                  sum the matching tag profiles, then remove watched videos. Evaluation uses the same profile formula on
                  training data only.
                </p>
              </>
            )}
          </Status>
        </section>
      </div>
    </>
  );
}

export default function UserExplorer() {
  const users = useUsers();
  return (
    <section id="viewer" className="bg-mist/65 py-24 sm:py-32">
      <div className="shell">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-deep">Personalized profiles</p>
        <h2 className="section-title mt-3">Explore a viewer, then inspect every score</h2>
        <p className="section-lede mt-5">
          Compare a user's tag interests with their top unwatched videos. The recommendation selector includes only users
          with exported lists; the profile file contains the full set of available user interests.
        </p>
        <Status resource={users}>
          {data => <Explorer userRecords={data.users} />}
        </Status>
      </div>
    </section>
  );
}
