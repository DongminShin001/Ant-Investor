/** Skeleton shown while a page loads. */
export default function Loading() {
  const block = "animate-pulse rounded-2xl bg-panel-2";
  return (
    <div className="mx-auto w-full max-w-wide space-y-4 px-4 py-6 sm:px-8 xl:px-10" aria-busy="true">
      <div className={`${block} h-8 w-2/3`} />
      <div className={`${block} h-40`} />
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`${block} h-24`} />
        ))}
      </div>
    </div>
  );
}
