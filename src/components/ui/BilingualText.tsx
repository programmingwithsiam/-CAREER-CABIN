export default function BilingualText({
  bn,
  en,
  className = "",
  englishClassName = "",
}: {
  bn: string;
  en: string;
  className?: string;
  englishClassName?: string;
}) {
  return (
    <span className={`inline-block align-top ${className}`}>
      <span lang="bn" className="block leading-snug">
        {bn}
      </span>
      <span
        lang="en"
        className={`mt-0.5 block text-xs font-normal text-[var(--muted)] ${englishClassName}`}
      >
        {en}
      </span>
    </span>
  );
}
