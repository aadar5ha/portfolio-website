/**
 * THE SHAPE OF ALL CONTENT. One description, used in three places:
 *   - the dashboard builds its forms from it,
 *   - the server checks every save and publish against it,
 *   - the public site gets its types from it.
 * To add a field: add one line here, then show it in the section's file in src/sections.
 */
type FieldType =
  | 'text'
  | 'long'
  | 'year'
  | 'percent'
  | 'month'
  | 'url'
  | 'email'
  | 'select'
  | 'tags'
  | 'image'
  | 'file'
  | 'document'
  | 'gallery'
  | 'toggle'
  | 'projects';
export interface Field {
  key: string;
  label: string;
  type: FieldType;
  help?: string;
  required?: boolean;
  max?: number;
  options?: readonly (readonly [value: string, label: string])[];
  placeholder?: string;
  half?: boolean;
}
const f = (key: string, label: string, type: FieldType, more: Partial<Field> = {}): Field => ({
  key,
  label,
  type,
  ...more,
});
const visible = f('visible', 'Show on the public website', 'toggle', {
  help: 'When off, this entry stays in the dashboard only. It is never sent to GitHub.',
});

export const PROFILE: Field[] = [
  f('fullName', 'Full name', 'text', { required: true, max: 80, half: true }),
  f('displayName', 'Display name', 'text', {
    required: true,
    max: 40,
    half: true,
    help: 'Shown at the top of the map.',
  }),
  f('tabTitle', 'Browser tab title', 'text', {
    max: 60,
    half: true,
    help: 'Left empty, the tab shows your display name.',
  }),
  f('status', 'Current status', 'text', {
    max: 80,
    half: true,
    placeholder: 'Student, freelancer, open to opportunities',
  }),
  f('location', 'Location', 'text', { max: 80, half: true, placeholder: 'City, Country' }),
  f('currentEducation', 'Current education', 'text', { max: 120, half: true }),
  f('photo', 'Profile photo', 'image'),
  f('shortBio', 'Short biography', 'text', {
    max: 200,
    help: 'One sentence. Search engines and link previews use it.',
  }),
  f('introduction', 'Professional introduction', 'long', { max: 1200, help: 'Opens the About section.' }),
  f('biography', 'Extended biography', 'long', { max: 6000, help: 'Optional. Follows the introduction.' }),
  f('interests', 'Career interests', 'tags'),
  f('goals', 'Goals', 'text', { max: 300 }),
  f('experience', 'Experience in one line', 'text', {
    max: 300,
    help: 'Shown in About me. Your full list has its own island.',
  }),
];

export interface Collection {
  key: CollectionKey;
  label: string;
  one: string;
  title: string;
  fields: Field[];
  blank: Record<string, unknown>;
  intro: string;
}
export type CollectionKey =
  'education' | 'services' | 'career' | 'skills' | 'projects' | 'achievements' | 'writeups';

export const SKILL_STATUS = [
  ['current', 'Currently used'],
  ['learning', 'Actively learning'],
  ['future', 'Future interest'],
] as const;
const CATEGORIES = [
  'Programming',
  'Web Development',
  'Backend',
  'Linux & Systems',
  'Networking',
  'Cybersecurity',
  'Tools & Workflow',
].map((c) => [c, c] as const);

/** The first one lets the website pick by the words in the title. The drawings are in src/components/Icon.tsx. */
const ICONS = [
  ['auto', 'Chosen for you'],
  ['bug', 'Bug'],
  ['lock', 'Lock'],
  ['flag', 'Flag'],
  ['shield', 'Shield'],
  ['terminal', 'Terminal'],
  ['code', 'Code'],
  ['network', 'Network'],
  ['search', 'Magnifying glass'],
  ['tools', 'Wrench'],
  ['book', 'Book'],
  ['pencil', 'Pencil'],
  ['medal', 'Medal'],
  ['certificate', 'Certificate'],
  ['cap', 'Graduation cap'],
  ['briefcase', 'Briefcase'],
] as const;
export type IconName = (typeof ICONS)[number][0];
const icon = f('icon', 'Drawing', 'select', { half: true, options: ICONS });

export const COLLECTIONS: Record<CollectionKey, Collection> = {
  education: {
    key: 'education',
    label: 'Education',
    one: 'education entry',
    title: 'qualification',
    intro: 'Schools, degrees and courses, in the order visitors see them.',
    blank: { status: 'ongoing' },
    fields: [
      f('qualification', 'Qualification', 'text', {
        required: true,
        max: 120,
        half: true,
        placeholder: 'BSc CSIT',
      }),
      f('field', 'Field of study', 'text', { max: 120, half: true }),
      f('institution', 'Institution', 'text', { max: 160, half: true }),
      f('location', 'Location', 'text', { max: 80, half: true }),
      f('startYear', 'Start year', 'year', { half: true }),
      f('endYear', 'End year, or expected graduation', 'year', { half: true }),
      f('status', 'Status', 'select', {
        half: true,
        options: [
          ['completed', 'Completed'],
          ['ongoing', 'Ongoing'],
          ['planned', 'Planned'],
        ],
      }),
      f('description', 'Description', 'long', { max: 1500 }),
      f('image', 'Image or certificate', 'file'),
      visible,
    ],
  },
  services: {
    key: 'services',
    label: 'Services',
    one: 'service',
    title: 'title',
    intro:
      'What people can ask you for, in the order visitors see them. List only what you can really do today.',
    blank: {},
    fields: [
      f('title', 'Name', 'text', { required: true, max: 80, half: true, placeholder: 'Web development' }),
      icon,
      f('description', 'What people get', 'long', {
        max: 800,
        help: 'One or two plain sentences read best.',
      }),
      f('includes', 'For example', 'tags', { help: 'Short examples of the work, shown as small tags.' }),
      visible,
    ],
  },
  career: {
    key: 'career',
    label: 'Experience',
    one: 'experience entry',
    title: 'role',
    intro:
      'Bug bounties, CTFs, internships, freelance work, volunteering, and the role you are aiming for, in the order visitors see them.',
    blank: { status: 'current', kind: 'none' },
    fields: [
      f('role', 'Role', 'text', { required: true, max: 120, half: true, placeholder: 'Bug bounty hunter' }),
      f('organization', 'Company or organization', 'text', { max: 160, half: true }),
      f('kind', 'Type', 'select', {
        half: true,
        options: [
          ['none', 'Not shown'],
          ['Internship', 'Internship'],
          ['Freelance', 'Freelance'],
          ['Independent', 'Independent: bug bounties, CTFs, home labs'],
          ['Volunteering', 'Volunteering'],
          ['Training', 'Training'],
        ],
      }),
      f('status', 'Status', 'select', {
        half: true,
        options: [
          ['current', 'Doing it now'],
          ['past', 'Finished'],
          ['goal', 'A goal, not started'],
        ],
      }),
      f('start', 'Start date', 'month', { half: true }),
      f('end', 'End date', 'month', { half: true }),
      f('location', 'Location', 'text', { max: 80, half: true }),
      icon,
      f('description', 'What you do, or want to do', 'long', {
        max: 1500,
        help: 'Two or three sentences read best. To add a link, write [name](https://…).',
      }),
      visible,
    ],
  },
  skills: {
    key: 'skills',
    label: 'Skills',
    one: 'skill',
    title: 'name',
    intro:
      'Move a skill between the three groups as you grow. A level and a time are optional: be honest, because people may ask about them.',
    blank: { status: 'learning', category: 'Programming' },
    fields: [
      f('name', 'Name', 'text', { required: true, max: 60, half: true }),
      f('category', 'Category', 'select', { half: true, options: CATEGORIES }),
      f('status', 'Status', 'select', { half: true, options: SKILL_STATUS }),
      f('percent', 'Level in percent', 'percent', {
        half: true,
        help: 'Fills the bar. Below 45 reads Beginner, below 80 Intermediate, from 80 Advanced. Left empty, the skill has no bar.',
      }),
      f('years', 'Experience', 'text', {
        max: 40,
        half: true,
        placeholder: '1 year',
        help: 'How long you have used it, for example “6 months” or “2 years”.',
      }),
      f('description', 'Description', 'text', {
        max: 300,
        help: 'What you can do with it, for example the kinds of problem you solve.',
      }),
      f('icon', 'Icon', 'image', { help: 'Optional. A small square image works best.' }),
      f('projects', 'Projects that use it', 'projects'),
      visible,
    ],
  },
  projects: {
    key: 'projects',
    label: 'Projects',
    one: 'project',
    title: 'name',
    intro: 'Featured projects come first, then the order below.',
    blank: { status: 'Ongoing', featured: false },
    fields: [
      f('name', 'Project name', 'text', { required: true, max: 100, half: true }),
      f('status', 'Status', 'select', {
        half: true,
        options: [
          ['Ongoing', 'Ongoing'],
          ['Completed', 'Completed'],
          ['Experiment', 'Experiment'],
        ],
      }),
      f('summary', 'Short description', 'text', { required: true, max: 300 }),
      f('details', 'Detailed description', 'long', { max: 8000 }),
      f('stack', 'Technologies used', 'tags'),
      f('github', 'GitHub URL', 'url', { half: true, placeholder: 'https://github.com/…' }),
      f('demo', 'Live demo URL', 'url', { half: true, placeholder: 'https://…' }),
      f('start', 'Start date', 'month', { half: true }),
      f('end', 'Completion date', 'month', { half: true }),
      f('cover', 'Cover image', 'image', { help: 'A wide image (16:9) works best.' }),
      f('coverAlt', 'Cover image description', 'text', {
        max: 200,
        help: 'Read aloud to visitors who cannot see the image.',
      }),
      f('gallery', 'Screenshots', 'gallery'),
      f('featured', 'Featured project', 'toggle'),
      visible,
    ],
  },
  achievements: {
    key: 'achievements',
    label: 'Credentials',
    one: 'credential',
    title: 'title',
    intro: 'Certificates, academic results and awards you hold.',
    blank: { kind: 'Certificate' },
    fields: [
      f('title', 'Title', 'text', { required: true, max: 160 }),
      f('kind', 'Type', 'select', {
        half: true,
        options: [
          ['Certificate', 'Certificate'],
          ['Academic', 'Academic'],
          ['Award', 'Award'],
        ],
      }),
      f('issuer', 'Issuing organization', 'text', { max: 120, half: true }),
      f('result', 'Result', 'text', { max: 60, half: true, placeholder: '1st place, Merit, 92%' }),
      f('date', 'Issue date', 'month', { half: true }),
      f('credentialId', 'Credential ID', 'text', { max: 120, half: true }),
      f('link', 'Verification URL', 'url', { placeholder: 'https://…' }),
      f('description', 'Description', 'long', {
        max: 1500,
        help: 'What it was, what you did, and what you learned.',
      }),
      f('tags', 'Skills it shows', 'tags'),
      f('file', 'Certificate file or image', 'file', {
        help: 'A picture (PNG, JPG) is shown large on the website. A PDF gets a button. Cover your address and ID numbers first.',
      }),
      visible,
    ],
  },
  writeups: {
    key: 'writeups',
    label: 'Write-ups',
    one: 'write-up',
    title: 'title',
    intro:
      'Write-ups, blog posts, guides and notes, in the order visitors see them. Once there are two types, visitors can filter by them. Write only about systems you were allowed to test, and check the rules of a lab first: some ask you to wait before sharing a solution.',
    blank: { level: 'none' },
    fields: [
      f('kind', 'Type', 'select', {
        half: true,
        options: [
          ['Write-up', 'Write-up: how you solved a lab or CTF'],
          ['Blog', 'Blog: a story or an opinion'],
          ['Guide', 'Guide: how to do something'],
          ['Notes', 'Notes: things worth remembering'],
        ],
      }),
      f('title', 'Title', 'text', { required: true, max: 160, placeholder: 'SQL injection in a login form' }),
      f('platform', 'Lab, event or subject', 'text', {
        max: 80,
        half: true,
        placeholder: 'PortSwigger, TryHackMe, Kali Linux',
      }),
      f('level', 'Difficulty', 'select', {
        half: true,
        options: [
          ['none', 'Not shown'],
          ['Easy', 'Easy'],
          ['Medium', 'Medium'],
          ['Hard', 'Hard'],
        ],
      }),
      f('date', 'Date', 'month', { half: true }),
      f('link', 'Or a link', 'url', {
        half: true,
        placeholder: 'https://…',
        help: 'For something published somewhere else.',
      }),
      f('summary', 'In one or two sentences', 'text', {
        max: 300,
        help: 'Shown on the card. Left empty, the card shows how the text begins.',
      }),
      f('body', 'The text', 'long', {
        max: 20000,
        help: 'For a write-up, a good order is: the goal, what you tried, what worked, how to fix it. Start a line with # for a heading or > for a tip. Put commands between two lines of ``` to show them as code. A line that says [screenshot 1] puts your first screenshot there.',
      }),
      f('tags', 'Tools and topics', 'tags'),
      f('gallery', 'Screenshots', 'gallery', {
        help: 'The first one is also the picture on the card. Hide passwords, keys and names of other people first.',
      }),
      visible,
    ],
  },
};

/** Uploading one adds the CV button. There is nothing else to switch on. */
export const CV: Field[] = [f('cv', 'CV / Resume', 'document')];
/** The theme a visitor gets before choosing one with the button in the header. */
export const LOOK: Field[] = [
  f('theme', 'Theme for new visitors', 'select', {
    half: true,
    options: [
      ['light', 'Light'],
      ['dark', 'Dark'],
      ['system', 'Same as their phone or computer'],
    ],
    help: 'Visitors can still switch with the button at the top of the website.',
  }),
];
export const CONTACT: Field[] = [
  f('email', 'Public email address', 'email', {
    help: 'Anyone can see this once published. Leave it empty to show no email.',
  }),
  f('invitation', 'Invitation', 'text', { max: 300, help: 'The sentence above your contact details.' }),
  f('topics', 'Email subjects to offer', 'tags', {
    help: 'Each becomes a link that opens an email with that subject.',
  }),
];
export const LINK: Field[] = [
  f('label', 'Name', 'text', { required: true, max: 40, half: true, placeholder: 'GitHub' }),
  f('url', 'Address', 'url', { half: true, placeholder: 'https://…' }),
];
export const WELCOME: Field[] = [
  f('greeting', 'Greeting', 'text', { max: 80 }),
  f('summary', 'What you do', 'text', { max: 240 }),
  f('availability', 'Open to', 'text', {
    max: 120,
    help: 'Tell clients and recruiters early, for example freelance work, internships or junior roles. Left empty, it is not shown.',
  }),
  f('invite', 'Invitation to explore', 'text', { max: 120 }),
];
export const SECTION_IDS = [
  'about',
  'services',
  'skills',
  'projects',
  'experience',
  'credentials',
  'writeups',
  'contact',
] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export const SECTION_NAMES: Record<SectionId, string> = {
  about: 'Profile, education and CV',
  services: 'Services',
  skills: 'Skills',
  projects: 'Projects',
  experience: 'Experience',
  credentials: 'Credentials',
  writeups: 'Write-ups',
  contact: 'Contact and social links',
};
export const ISLAND_NAMES = [
  'Lake hills',
  'Temple terraces',
  'Forest archive',
  'Grid city',
  'Open pit',
  'Sagarmatha',
  'Rhododendron hills',
  'Harbour',
];
/** Every island is a machine on one network. Its host name follows from its title, its address from its place in the row. */
export const ROLES: Record<SectionId, string> = {
  about: 'Gateway',
  services: 'Application Server',
  skills: 'Compute Cluster',
  projects: 'Data Center',
  experience: 'Log Server',
  credentials: 'Certificate Authority',
  writeups: 'Knowledge Base',
  contact: 'Mail Server',
};
export const CHECKPOINT: Field[] = [
  f('title', 'Name on the map', 'text', { required: true, max: 60, half: true }),
  f('role', 'Network role', 'text', {
    max: 30,
    half: true,
    placeholder: 'Data Center',
    help: 'Shown as TYPE beside the island. Left empty, that row is not shown.',
  }),
  f('intro', 'Opening line in the popup', 'text', { max: 240 }),
];
export const FOOTER: Field[] = [
  f('handle', 'Handle', 'text', { max: 40, half: true }),
  f('since', 'Copyright from', 'year', { half: true, help: 'The current year is added by itself.' }),
  f('tagline', 'Tagline', 'text', { max: 160 }),
  f('rights', 'Rights', 'text', { max: 120 }),
  f('notice', 'Notice', 'text', { max: 240 }),
];

/* ---------------------------------------------------------------- the types that follow from it */
type Maybe<T = string> = T | null;
interface Entry {
  id: string;
  visible: boolean;
}
interface Profile {
  fullName: string;
  displayName: string;
  tabTitle: Maybe;
  status: Maybe;
  location: Maybe;
  currentEducation: Maybe;
  photo: Maybe;
  shortBio: Maybe;
  introduction: Maybe;
  biography: Maybe;
  interests: string[];
  goals: Maybe;
  experience: Maybe;
}
export interface Education extends Entry {
  qualification: string;
  field: Maybe;
  institution: Maybe;
  location: Maybe;
  startYear: Maybe<number>;
  endYear: Maybe<number>;
  status: 'completed' | 'ongoing' | 'planned';
  description: Maybe;
  image: Maybe;
}
interface Service extends Entry {
  title: string;
  icon?: IconName;
  description: Maybe;
  includes: string[];
}
export interface Career extends Entry {
  role: string;
  organization: Maybe;
  kind: string;
  status: 'current' | 'past' | 'goal';
  start: Maybe;
  end: Maybe;
  location: Maybe;
  icon?: IconName;
  description: Maybe;
}
export interface Skill extends Entry {
  name: string;
  category: string;
  status: 'current' | 'learning' | 'future';
  percent?: Maybe<number>;
  years?: Maybe;
  description: Maybe;
  icon: Maybe;
  projects: string[];
}
export interface Project extends Entry {
  name: string;
  status: string;
  summary: Maybe;
  details: Maybe;
  stack: string[];
  github: Maybe;
  demo: Maybe;
  start: Maybe;
  end: Maybe;
  cover: Maybe;
  coverAlt: Maybe;
  gallery: { file: string; alt: string }[];
  featured: boolean;
}
export interface Achievement extends Entry {
  title: string;
  kind: 'Certificate' | 'Academic' | 'Award';
  issuer: Maybe;
  result?: Maybe;
  tags?: string[];
  date: Maybe;
  credentialId: Maybe;
  link: Maybe;
  description: Maybe;
  file: Maybe;
}
export interface Writeup extends Entry {
  title: string;
  kind?: 'Write-up' | 'Blog' | 'Guide' | 'Notes';
  platform: Maybe;
  level: 'none' | 'Easy' | 'Medium' | 'Hard';
  date: Maybe;
  link: Maybe;
  summary: Maybe;
  body: Maybe;
  tags: string[];
  gallery: { file: string; alt: string }[];
}
interface Checkpoint {
  id: SectionId;
  title: string;
  role: Maybe;
  intro: Maybe;
  visible: boolean;
}
export interface Content {
  /** Raised by one when content is edited in the repository instead of the dashboard. The dashboard then merges those edits into the draft. */
  edition: number;
  profile: Profile;
  education: Education[];
  services: Service[];
  career: Career[];
  skills: Skill[];
  projects: Project[];
  achievements: Achievement[];
  writeups: Writeup[];
  cv: Maybe;
  look: { theme: 'light' | 'dark' | 'system' };
  contact: {
    email: Maybe;
    invitation: Maybe;
    topics: string[];
    links: { id: string; label: string; url: Maybe }[];
  };
  map: {
    welcome: { greeting: Maybe; summary: Maybe; availability: Maybe; invite: Maybe };
    checkpoints: Checkpoint[];
  };
  footer: { handle: Maybe; since: Maybe<number>; tagline: Maybe; rights: Maybe; notice: Maybe };
}
