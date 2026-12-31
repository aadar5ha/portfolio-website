/** All words, links and images on the site come from content/site.json, which the dashboard edits. Nothing personal belongs in the components. */
import type { Content } from '../../cms/schema';
import saved from '../../content/site.json';

/** The dashboard's private preview (admin/preview.ts) puts the draft here before the site starts. */
const draft = (globalThis as { portfolioDraft?: Content }).portfolioDraft;
const content = draft ?? (saved as unknown as Content);

export const { profile, education, services, skills, achievements, writeups, career, contact, footer, look } =
  content;
export const { welcome, checkpoints } = content.map;
/** Featured ones first. */
export const projects = [...content.projects].sort((a, b) => Number(b.featured) - Number(a.featured));

function cvLink(file: string) {
  const name = `${profile.fullName ?? ''} CV`.trim().replace(/[^\p{L}\p{N}]+/gu, '-');
  return { href: file, download: name + file.slice(file.lastIndexOf('.')) };
}
/** For the CV button and the link in About me. They appear once a CV is uploaded; visitors save it under the owner's name. */
export const cv = content.cv ? cvLink(content.cv) : null;

/** A section's name where space is short: "Awards" for "Awards and Results". */
export const brief = (title: string) => title.split(/ (?:and|&) /i)[0];

/** A title as one word for addresses and commands: "say-hello" for "Say hello". */
export const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
