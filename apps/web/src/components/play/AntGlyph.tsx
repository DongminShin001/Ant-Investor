/** The ant from the logo on its own, drawn in the current text color. */
export function AntGlyph({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="6 4 21 19" className={className} aria-hidden>
      <g fill="currentColor">
        <circle cx="22.5" cy="11" r="2.6" />
        <ellipse cx="17.5" cy="14.6" rx="2.4" ry="2" transform="rotate(-35 17.5 14.6)" />
        <ellipse cx="11.6" cy="18.6" rx="3.8" ry="2.9" transform="rotate(-35 11.6 18.6)" />
      </g>
      <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none">
        <path d="M23.6 8.6 L25.4 5.8" />
        <path d="M21.6 8.4 L21.2 5.4" />
        <path d="M16.2 16.2 L14.6 20.4" />
        <path d="M18.6 15.8 L19.6 20" />
        <path d="M17 13.2 L14.6 10.6" />
      </g>
    </svg>
  );
}
