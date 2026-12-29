/** One day's news text, in the version the reader chose. */
export function NewsText({ easy, advanced }: { easy: string; advanced: string }) {
  return (
    <>
      <p className="text-xl font-bold leading-snug adv:hidden sm:text-2xl">{easy}</p>
      <p className="text-base leading-relaxed easy:hidden sm:text-lg">{advanced}</p>
    </>
  );
}
