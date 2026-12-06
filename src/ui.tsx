import type { ReactNode } from "react";

export const Card = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="card flex flex-col gap-3">
    <div className="flex min-h-6 items-center justify-between gap-2">
      <h2 className="label">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="text-xs leading-relaxed text-ink/70">{children}</p>
);


export const TargetIcon = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
    <circle cx="12" cy="12" r="7" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
  </svg>
);

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded border border-ink/20 bg-card px-1.5 py-0.5 text-[11px] font-medium leading-none text-ink/80">{children}</kbd>
);
