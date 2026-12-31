import type { Deployment } from '../api';

const STATUS: Record<Deployment['state'], [tone: string, title: string, text: string]> = {
  none: ['idle', 'Not published from here yet', 'The website shows the content it was built with.'],
  live: ['good', 'Published and live', 'The website is showing your latest published content.'],
  pending: [
    'wait',
    'Deployment pending',
    'Published to GitHub. Cloudflare is building the website, usually for one to three minutes.',
  ],
  failed: ['bad', 'Deployment failed', 'Visitors still see the previous version.'],
  unknown: ['bad', 'Not confirmed', ''],
};

/** Whether visitors already see what was published. */
export function Status({ d }: { d: Deployment }) {
  const [tone, title, text] = STATUS[d.state];
  return (
    <div className={`status ${tone}`} role="status">
      <i aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <p>
          {text} {d.detail}
        </p>
      </div>
    </div>
  );
}
