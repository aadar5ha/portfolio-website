import type { ReactNode } from 'react';

/** **bold**, *italic*, `code` and [links](https://…). Text is never treated as HTML, so nothing typed in the dashboard can run as code. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g).map((t, i) => {
    const link = /^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/.exec(t);
    if (link) return <a key={i} className="link" href={link[2]} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
    if (/^\*\*.+\*\*$/.test(t)) return <strong key={i}>{t.slice(2, -2)}</strong>;
    if (/^`.+`$/.test(t)) return <code key={i}>{t.slice(1, -1)}</code>;
    if (/^\*.+\*$/.test(t)) return <em key={i}>{t.slice(1, -1)}</em>;
    return t;
  });
}
/** A small, safe part of Markdown: paragraphs, headings (#), lists (- item) and the inline marks above. */
export const Markdown = ({ text }: { text: string }) => <>{text.split(/\n\s*\n/).filter((b) => b.trim()).map((block, i) => {
  const lines = block.trim().split('\n'), head = /^#{1,4}\s+(.+)$/.exec(lines[0]);
  if (head && lines.length === 1) return <h4 key={i}>{inline(head[1])}</h4>;
  if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return <ul key={i} className="bullets">{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*]\s+/, ''))}</li>)}</ul>;
  return <p key={i}>{lines.flatMap((l, j) => (j ? [<br key={`b${j}`} />, ...inline(l)] : inline(l)))}</p>;
})}</>;
