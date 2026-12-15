/** Percent change with arrow, colored up/down. */
export function Change({ pct, pill = false }: { pct: number; pill?: boolean }) {
  const up = pct >= 0;
  const color = up ? "text-up" : "text-down";
  const bg = pill ? (up ? "bg-up-soft" : "bg-down-soft") + " rounded-md px-2 py-0.5" : "";
  return (
    <span className={`num font-semibold ${color} ${bg}`}>
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(2)}%
    </span>
  );
}
