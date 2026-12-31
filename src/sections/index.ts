import type { ComponentType } from 'react';
import type { SectionId } from '../../cms/schema';
import { About } from './About';
import { Contact } from './Contact';
import { Credentials } from './Credentials';
import { Experience } from './Experience';
import { Projects } from './Projects';
import { Services } from './Services';
import type { SectionProps } from './shared';
import { Skills } from './Skills';
import { Writeups } from './Writeups';

/**
 * What each panel shows. One file per section, laid out for what it holds.
 * They only show what content/site.json provides; no personal details belong in the code.
 */
export const sections: Record<SectionId, ComponentType<SectionProps>> = {
  about: About,
  services: Services,
  skills: Skills,
  projects: Projects,
  experience: Experience,
  credentials: Credentials,
  writeups: Writeups,
  contact: Contact,
};
