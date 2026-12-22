/** The Uncontained mark: a container broken open at one corner, with a block escaping. */
export default function LogoMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect width="64" height="64" rx="14" fill="#090d16" />
      <path d="M36 13H21a8 8 0 0 0-8 8v22a8 8 0 0 0 8 8h22a8 8 0 0 0 8-8V28" fill="none" stroke="#00f0ff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="41" y="7" width="15" height="15" rx="3.5" fill="#8b5cf6" transform="rotate(12 48.5 14.5)" />
      <rect x="29" y="28" width="8" height="8" rx="2" fill="#00f0ff" opacity=".55" />
    </svg>
  );
}
