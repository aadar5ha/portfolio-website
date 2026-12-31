/** All words, links and images on the site come from content/site.json, which the dashboard edits. Nothing personal belongs in the components. */
import saved from '../../content/site.json';
import type { Content, SectionId } from '../../cms/schema';

/** The dashboard's private preview (admin/preview.ts) puts the draft here before the site starts. */
const draft = (globalThis as { portfolioDraft?: Content }).portfolioDraft;
const content = draft ?? (saved as unknown as Content);

export const { profile, education, services, skills, achievements, writeups, contact, footer, career } = content;
export const projects = [...content.projects].sort((a, b) => Number(b.featured) - Number(a.featured));
export const { welcome, checkpoints } = content.map;
/** The Download CV button and the link in About me. They appear once a CV is uploaded in the dashboard. Visitors save it under your name. */
export const cv = content.cv ? { href: content.cv, download: `${[profile.fullName, 'CV'].filter(Boolean).join(' ').replace(/[^\p{L}\p{N}]+/gu, '-')}${content.cv.slice(content.cv.lastIndexOf('.'))}` } : null;

const count = (n: number, one: string, many = `${one}s`) => (n ? `${n} ${n === 1 ? one : many}` : '');
/** A section's name where space is short: "Awards" for "Awards and Results". */
export const brief = (title: string) => title.split(/ (?:and|&) /i)[0];
/** What an island holds, in a few words, always worked out from the content itself. */
export const holds: Record<SectionId, string> = {
  about: [profile.location, education.find((e) => e.status === 'ongoing')?.qualification].filter(Boolean).join(' · '),
  projects: count(projects.length, 'project'), services: count(services.length, 'service'), skills: count(skills.length, 'skill'), experience: count(career.length, 'entry', 'entries'),
  credentials: count(achievements.length, 'credential'), writeups: count(writeups.length, 'write-up'), contact: [contact.email && 'Email', ...contact.links.map((l) => l.label)].filter(Boolean).join(' · '),
};
