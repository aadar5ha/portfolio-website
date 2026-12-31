import { COLLECTIONS, type CollectionKey } from '../../cms/schema';
import { when } from '../api';
import { useStore } from '../store';
import { list, Head } from './shared';
import { Status } from './Status';

export function Overview() {
  const { state, content, dirty, pending } = useStore();
  const n = (k: CollectionKey) => list(content, k).length;
  const counts: [CollectionKey, string][] = [
    ['projects', 'Projects'],
    ['services', 'Services'],
    ['skills', 'Skills'],
    ['education', 'Education'],
    ['achievements', 'Credentials'],
    ['writeups', 'Write-ups'],
  ];
  return (
    <>
      <Head title="Overview" />
      <Status d={state.deployment} />
      <dl className="facts">
        <div>
          <dt>Last published</dt>
          <dd>{state.publishedAt ? when(state.publishedAt) : 'Not yet'}</dd>
        </div>
        <div>
          <dt>Draft saved</dt>
          <dd>{state.saved ? when(state.saved.at) : 'No draft yet'}</dd>
        </div>
        <div>
          <dt>Waiting to publish</dt>
          <dd>
            <a href="#/publish">{pending.length === 1 ? '1 change' : `${pending.length} changes`}</a>
            {dirty && ', plus unsaved edits'}
          </dd>
        </div>
      </dl>
      <ul className="counts">
        {counts.map(([k, l]) => (
          <li key={k}>
            <a href={`#/${k}`}>
              <b>{n(k)}</b>
              {l}
            </a>
          </li>
        ))}
      </ul>
      <section>
        <h2>Add something</h2>
        <div className="actions">
          {(
            ['projects', 'services', 'career', 'skills', 'education', 'achievements', 'writeups'] as const
          ).map((k) => (
            <a key={k} className="plain" href={`#/${k}/new`}>
              New {COLLECTIONS[k].one}
            </a>
          ))}
          <a className="plain" href="#/cv">
            {content.cv ? 'Replace CV' : 'Upload CV'}
          </a>
        </div>
      </section>
      <section>
        <h2>The website now</h2>
        <p className="soft">What visitors see at this moment.</p>
        <div className="shot-frame">
          <iframe src="/" title="The live website" tabIndex={-1} loading="lazy" />
        </div>
        <p>
          <a href="/" target="_blank" rel="noopener">
            Open the website
          </a>
        </p>
      </section>
    </>
  );
}
