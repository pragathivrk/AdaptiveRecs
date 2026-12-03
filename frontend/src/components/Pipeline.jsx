import { useMemo, useState } from 'react';
import AsciiStream from './standins/AsciiStream.jsx';
import TerminalReplay from './standins/TerminalReplay.jsx';
import { STAGES, terminalScript } from '../lib/pipeline.js';

export default function Pipeline({ scores }) {
  const [stageId, setStageId] = useState(STAGES[0].id);
  const stage = STAGES.find(item => item.id === stageId);
  const data = scores.status === 'ready' ? scores.data : null;
  const script = useMemo(() => terminalScript(stage, data), [stage, data]);

  return (
    <section id="pipeline" className="bg-mist pt-24 pb-24 sm:pt-32 sm:pb-32">
      <div className="shell">
        <h2 className="section-title">From raw logs to a ranked list</h2>
        <p className="section-lede mt-5">
          Five stages run in order on Hadoop and Spark. Pick one to see the commands behind it.
        </p>
      </div>

      <AsciiStream className="mt-8 h-44 w-full sm:h-60" />

      <div className="shell mt-10 grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <ol className="space-y-1">
          {STAGES.map((item, i) => {
            const selected = item.id === stageId;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setStageId(item.id)}
                  className={`grid w-full grid-cols-[2rem_1fr] gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors ${
                    selected ? 'bg-paper shadow-[0_12px_32px_-22px_rgb(16_26_51/0.35)]' : 'hover:bg-paper/60'
                  }`}
                >
                  <span
                    className={`flex size-7 items-center justify-center rounded-full text-sm tabular-nums ${
                      selected ? 'bg-blue text-paper' : 'border border-rule bg-paper text-slate'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span>
                    <span className="block pt-0.5 font-medium">{item.title}</span>
                    {selected && <span className="mt-1 block text-[0.9375rem] leading-relaxed text-slate">{item.summary}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="min-w-0">
          <TerminalReplay key={`${stage.id}-${data ? 'scored' : 'plain'}`} script={script} title="spark container" height={360} />
          <p className="mt-3 text-sm leading-relaxed text-slate">
            A scripted replay of each script’s closing message and the committed scores, not a live run. The pipeline
            expects the KuaiRand files to be in Hadoop already.
          </p>
        </div>
      </div>
    </section>
  );
}
