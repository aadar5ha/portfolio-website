import { Fragment, type ReactNode } from 'react';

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
const blocks = (text: string) => text.split(/\n\s*\n/).filter((b) => b.trim()).map((block, i) => {
  const lines = block.trim().split('\n'), head = /^#{1,4}\s+(.+)$/.exec(lines[0]);
  if (head && lines.length === 1) return <h4 key={i}>{inline(head[1])}</h4>;
  for (const [mark, List] of [[/^\s*[-*]\s+/, 'ul'], [/^\s*\d+[.)]\s+/, 'ol']] as const) if (lines.every((l) => mark.test(l))) return <List key={i} className="bullets">{lines.map((l, j) => <li key={j}>{inline(l.replace(mark, ''))}</li>)}</List>;
  return <p key={i}>{lines.flatMap((l, j) => (j ? [<br key={`b${j}`} />, ...inline(l)] : inline(l)))}</p>;
});
/** A small, safe part of Markdown: paragraphs, headings (#), lists (- item, 1. item), code between two lines of ``` and the inline marks above. */
export const Markdown = ({ text }: { text: string }) => <>{text.split(/^```.*\n([\s\S]*?)\n?^```[ \t]*$/m).map((part, i) => (i % 2 ? <pre key={i}><code>{part}</code></pre> : <Fragment key={i}>{blocks(part)}</Fragment>))}</>;
