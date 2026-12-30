/** All words, links and images on the site come from content/site.json, which the dashboard edits. Nothing personal belongs in the components. */
import saved from '../../content/site.json';
import type { Content } from '../../cms/schema';

/** The dashboard's private preview (admin/preview.ts) puts the draft here before the site starts. */
const draft = (globalThis as { portfolioDraft?: Content }).portfolioDraft;
const content = draft ?? (saved as unknown as Content);

export const { profile, education, skills, services, achievements, documents, contact, footer } = content;
export const career = content.career ?? [];
export const projects = [...content.projects].sort((a, b) => Number(b.featured) - Number(a.featured));
export const { welcome, checkpoints } = content.map;
