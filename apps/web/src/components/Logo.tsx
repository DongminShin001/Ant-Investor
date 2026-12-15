/** Ant Investor mark: a simple geometric ant (head, body, abdomen) climbing an up-line. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--accent-bg)" />
      <path d="M5 24 L12 18 L17 21 L27 10" fill="none" stroke="var(--on-accent)" strokeOpacity="0.25" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="var(--on-accent)">
        <circle cx="22.5" cy="11" r="2.6" />
        <ellipse cx="17.5" cy="14.6" rx="2.4" ry="2" transform="rotate(-35 17.5 14.6)" />
        <ellipse cx="11.6" cy="18.6" rx="3.8" ry="2.9" transform="rotate(-35 11.6 18.6)" />
      </g>
      <g stroke="var(--on-accent)" strokeWidth="1.3" strokeLinecap="round" fill="none">
        <path d="M23.6 8.6 L25.4 5.8" />
        <path d="M21.6 8.4 L21.2 5.4" />
        <path d="M16.2 16.2 L14.6 20.4" />
        <path d="M18.6 15.8 L19.6 20" />
        <path d="M17 13.2 L14.6 10.6" />
      </g>
    </svg>
  );
}

export function Logo({ title, slogan }: { title: string; slogan?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className="block text-[15px] font-extrabold tracking-tight">{title}</span>
        {slogan && <span className="hidden text-[11px] text-muted lg:block">{slogan}</span>}
      </span>
    </span>
  );
}
