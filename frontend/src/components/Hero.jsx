import Status from './Status.jsx';
import TasteRadar from './TasteRadar.jsx';
import GradientASCII from './gradient-ascii/GradientASCII.jsx';

const SKY = ['#00f0ff', '#111121', '#8a2be2', '#493074'];

export default function Hero({ userRecords, users, userId, onSelectUser, interests, bias }) {
  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-70">
        <GradientASCII
          colors={SKY}
          shape="horizon"
          characters=" ·:+=xX#@"
          cellSize={19}
          density={0.72}
          glow={0.35}
          lightMode={false}
          fontFamily="'JetBrains Mono Variable', ui-monospace, monospace"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_52%_4%,rgba(0,240,255,0.10),transparent_48%),linear-gradient(180deg,rgba(7,7,11,0.16),var(--color-paper)_96%)]" />
      </div>

      <div className="shell grid min-h-[min(48rem,calc(100svh-4rem))] items-center gap-10 pt-20 pb-14 sm:pt-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <div className="relative z-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/5 px-4 py-2 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-cyan">
            <span className="size-1.5 animate-pulse rounded-full bg-cyan shadow-[0_0_12px_#00f0ff]" />
            KuaiRand-1K <span className="text-slate">/</span> Spark recommender
          </p>
          <h1 className="mt-7 max-w-[12ch] font-display text-[clamp(3rem,2rem+5vw,6rem)] leading-[0.88] font-bold tracking-[-0.065em] text-ink">
            A feed that follows your signal.
          </h1>
          <p className="mt-6 max-w-[32rem] text-lg leading-relaxed text-slate">
            Recency-weighted video recommendations, made visible. Explore the exported profile, then test feedback in a local preview.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#viewer" className="neon-button rounded-xl bg-cyan px-5 py-3 font-semibold text-[#07070b] transition-transform hover:-translate-y-0.5">
              Explore a profile <span className="ml-2" aria-hidden="true">↘</span>
            </a>
            <a href="#results" className="rounded-xl border border-rule bg-white/[0.03] px-5 py-3 font-semibold text-ink transition-colors hover:border-violet/50 hover:text-violet">
              View evaluation
            </a>
          </div>
          <div className="mt-12 grid max-w-lg grid-cols-3 gap-2 border-t border-rule pt-5">
            {[
              { value: '1,000', label: 'users' },
              { value: '4.37M', label: 'unique videos' },
              { value: '11.71M', label: 'interactions' }
            ].map(item => (
              <div key={item.label}>
                <p className="font-mono text-xl font-semibold tracking-tight text-ink sm:text-2xl">{item.value}</p>
                <p className="mt-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-slate">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <label htmlFor="hero-user-select" className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-slate">Active profile</label>
            <select
              id="hero-user-select"
              value={userId ?? ''}
              disabled={!users.length}
              onChange={event => onSelectUser(Number(event.target.value))}
              className="max-w-48 rounded-lg border border-cyan/25 bg-[#101018] px-3 py-2 font-mono text-xs text-cyan outline-none focus:border-cyan"
            >
              {users.map(id => <option key={id} value={id}>User {id}</option>)}
              {!users.length && <option value="">Loading profiles…</option>}
            </select>
          </div>
          <Status resource={interests}>
            {data => <TasteRadar key={userId} profile={data.byUser.get(userId) ?? []} userId={userId} bias={bias} isSample={data.isSample} />}
          </Status>
          {userRecords.status === 'error' && <p className="mt-3 text-sm text-amber">User profiles are unavailable: {userRecords.message}</p>}
        </div>
      </div>
    </section>
  );
}
