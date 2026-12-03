import { NAV, REPO_URL } from '../lib/site.js';

// Three bars growing stronger: older views count for less than newer ones.
export function Mark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-blue" aria-hidden="true">
      <rect x="2" y="3" width="5" height="18" rx="2.5" opacity="0.3" />
      <rect x="9.5" y="3" width="5" height="18" rx="2.5" opacity="0.6" />
      <rect x="17" y="3" width="5" height="18" rx="2.5" />
    </svg>
  );
}

export default function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-rule/70 bg-paper/85 backdrop-blur-md">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight">
          <Mark />
          AdaptiveRecs
        </a>
        <nav aria-label="Sections" className="flex items-center gap-1 text-[0.9375rem]">
          {NAV.map(item => (
            <a
              key={item.href}
              href={item.href}
              className="hidden rounded-full px-3.5 py-1.5 text-slate transition-colors hover:bg-mist hover:text-ink md:block"
            >
              {item.label}
            </a>
          ))}
          <a
            href={REPO_URL}
            className="ml-2 rounded-full border border-rule px-4 py-1.5 font-medium transition-colors hover:border-ink"
          >
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
