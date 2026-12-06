import { useState } from 'react';
import Status, { SampleNote } from './Status.jsx';
import AdaptiveFeed from './AdaptiveFeed.jsx';
import TransparencyDrawer from './TransparencyDrawer.jsx';
import { topInterests } from '../data/transform.js';

const number = value => new Intl.NumberFormat().format(value);
const RANKINGS = [
  { key: 'score', label: 'Interest score' },
  { key: 'interactions', label: 'Interactions' }
];

function Bar({ value, max }) {
  const width = max > 0 ? (Math.max(0, value) / max) * 100 : 0;
  return (
    <span className="block h-2 overflow-hidden rounded-full bg-white/[0.06]">
      <span className="block h-full rounded-full bg-gradient-to-r from-cyan to-violet" style={{ width: `${width}%` }} />
    </span>
  );
}

function InterestList({ profile, userId, ranking, showAll, onToggleAll }) {
  const byUser = new Map([[userId, profile]]);
  const rows = topInterests(byUser, userId, ranking, showAll ? Infinity : 8);
  const max = Math.max(...rows.map(row => row[ranking]), 0);
  return (
    <>
      <div className="mt-5 grid grid-cols-[2.5rem_3.5rem_minmax(2rem,1fr)_3.2rem] gap-2 px-2 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-slate">
        <span>Tag</span><span>Score</span><span>Signal</span><span className="text-right">Events</span>
      </div>
      <ul className="mt-2 divide-y divide-rule">
        {rows.map(row => (
          <li key={row.tag} className="grid grid-cols-[2.5rem_3.5rem_minmax(2rem,1fr)_3.2rem] items-center gap-2 rounded-lg px-2 py-2.5 text-xs" title={`${row.tag}: ${row.score.toFixed(3)} from ${number(row.interactions)} interactions`}>
            <span className="font-mono text-ink">{row.tag}</span>
            <span className="font-mono tabular-nums text-cyan">{row.score.toFixed(2)}</span>
            <Bar value={row[ranking]} max={max} />
            <span className="text-right font-mono tabular-nums text-slate">{number(row.interactions)}</span>
          </li>
        ))}
      </ul>
      {profile.length > 8 && (
        <button type="button" onClick={onToggleAll} aria-expanded={showAll} className="mt-4 rounded-full border border-rule px-3 py-1.5 font-mono text-[0.63rem] text-slate transition-colors hover:border-cyan hover:text-cyan">
          {showAll ? 'TOP 8' : `ALL ${number(profile.length)} TAGS`}
        </button>
      )}
    </>
  );
}

function Explorer({ userRecords, users, userId, onSelectUser, interests, recommendations, bias, onBiasChange, events, latency, onSignal, onReset, resetKey }) {
  const [ranking, setRanking] = useState('score');
  const [showAllInterests, setShowAllInterests] = useState(false);
  const profileUserCount = userRecords.data.users.filter(user => user.has_interests).length;
  const selectedIndex = users.indexOf(userId);
  const profile = interests.status === 'ready' ? interests.data.byUser.get(userId) ?? [] : [];
  const recItems = recommendations.status === 'ready' ? recommendations.data.byUser.get(userId) ?? [] : [];
  const step = 'grid size-10 place-items-center rounded-xl border border-rule bg-white/[0.025] font-mono text-lg text-slate transition-colors hover:border-cyan hover:text-cyan disabled:cursor-default disabled:opacity-30';

  return (
    <>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rule bg-white/[0.025] px-4 py-4 sm:px-6">
        <div>
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-violet">PROFILE SELECTOR</p>
          <p className="mt-1 font-display text-lg font-semibold">User {userId ?? '—'} <span className="ml-2 text-xs font-normal text-slate">{users.length} recommendation profiles · {number(profileUserCount)} interest profiles</span></p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous user" className={step} disabled={selectedIndex <= 0} onClick={() => onSelectUser(users[selectedIndex - 1])}>‹</button>
          <select aria-label="Choose user profile" value={userId ?? ''} onChange={event => onSelectUser(Number(event.target.value))} className="min-w-32 rounded-xl border border-cyan/25 bg-[#101018] px-4 py-2.5 font-mono text-xs text-cyan outline-none focus:border-cyan">
            {users.map(id => <option key={id} value={id}>USER {id}</option>)}
          </select>
          <button type="button" aria-label="Next user" className={step} disabled={selectedIndex >= users.length - 1} onClick={() => onSelectUser(users[selectedIndex + 1])}>›</button>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <Status resource={recommendations}>
          {data => <AdaptiveFeed key={userId} items={data.byUser.get(userId) ?? []} isSample={data.isSample} bias={bias} onSignal={onSignal} onReset={onReset} resetKey={resetKey} />}
        </Status>

        <div className="space-y-5 xl:sticky xl:top-20">
          <TransparencyDrawer bias={bias} onBiasChange={onBiasChange} events={events} latency={latency} onReset={onReset} />
          <section className="glass-panel rounded-[1.5rem] p-5" aria-labelledby="profile-signals-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-violet">EXPORTED FEATURES</p>
                <h3 id="profile-signals-title" className="mt-1 font-display text-lg font-semibold">Interest signals</h3>
              </div>
              <fieldset>
                <legend className="sr-only">Sort interest signals</legend>
                <div className="inline-flex rounded-full border border-rule bg-white/[0.025] p-1">
                  {RANKINGS.map(option => (
                    <button key={option.key} type="button" aria-pressed={ranking === option.key} onClick={() => setRanking(option.key)} className={`rounded-full px-2.5 py-1.5 font-mono text-[0.58rem] transition-colors ${ranking === option.key ? 'bg-violet/20 text-violet' : 'text-slate hover:text-ink'}`}>
                      {option.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
            <Status resource={interests}>
              {data => (
                <>
                  {data.isSample && <div className="mt-4"><SampleNote file="interests.csv" /></div>}
                  <div className="overflow-x-auto">
                    <div className="min-w-[19rem]">
                      <InterestList profile={profile} userId={userId} ranking={ranking} showAll={showAllInterests} onToggleAll={() => setShowAllInterests(value => !value)} />
                    </div>
                  </div>
                </>
              )}
            </Status>
          </section>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap justify-between gap-2 font-mono text-[0.6rem] uppercase tracking-[0.13em] text-slate">
        <span>Recommendations are the exported batch ranking</span>
        <span>Feedback actions are session-only</span>
      </div>
    </>
  );
}

export default function UserExplorer(props) {
  const { userRecords } = props;
  return (
    <section id="viewer" className="bg-mist/35 py-20 sm:py-28">
      <div className="shell">
        <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-cyan">INTERACTIVE PROFILE LAB</p>
        <h2 className="section-title mt-3">Tune the preview. Inspect the ranking.</h2>
        <Status resource={userRecords}>
          {data => <Explorer {...props} userRecords={data} />}
        </Status>
      </div>
    </section>
  );
}
