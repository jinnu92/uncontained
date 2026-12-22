/**
 * Renders the two bits of markup content files may use in plain-text fields: `code` and **bold**.
 * Everything else is plain text (React escapes it), so content cannot inject HTML.
 */
export default function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") && p.length > 1 ? (
          <code key={i} className="rounded bg-cyan/[0.08] px-1 py-px font-mono text-[0.88em] text-cyan-100">{p.slice(1, -1)}</code>
        ) : p.startsWith("**") && p.endsWith("**") && p.length > 3 ? (
          <strong key={i} className="font-semibold text-white">{p.slice(2, -2)}</strong>
        ) : (
          p
        ),
      )}
    </>
  );
}
