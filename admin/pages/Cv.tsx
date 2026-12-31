import { CV } from '../../cms/schema';
import { useStore } from '../store';
import { Form } from '../fields';
import { Head } from './shared';

/** What is happening with the CV, in the order it happens. */
export function CvPage() {
  const { state, content, edit } = useStore();
  const live = state.published.cv;
  const now = content.cv;
  const [tone, title, text] =
    now && now === live
      ? [
          'good',
          'Your CV is published',
          'Visitors find the CV button at the top of the website, and a link in About me.',
        ]
      : now
        ? [
            'wait',
            live ? 'The new CV is not published yet' : 'Not published yet',
            `Choose Save draft, then Publish Changes. ${live ? 'Until then visitors get the old one.' : 'Then the CV button appears at the top of the website.'}`,
          ]
        : live
          ? [
              'wait',
              'The CV is still on the website',
              'It leaves the website after Save draft and Publish Changes.',
            ]
          : ['idle', 'No CV yet', 'The website shows no CV button until you publish one.'];
  return (
    <>
      <Head title="CV / Resume">Upload your CV here and visitors can download it.</Head>
      <div className={`status ${tone}`} role="status">
        <i aria-hidden="true" />
        <div>
          <strong>{title}</strong>
          <p>{text}</p>
        </div>
      </div>
      <Form
        fields={CV}
        value={{ cv: now }}
        onChange={(_, v) =>
          edit((c) => {
            c.cv = v as string | null;
          })
        }
      />
      <section>
        <h2>Before you upload</h2>
        <ul className="points">
          <li>
            Take out your home address, phone number, birth date and ID numbers. Anyone can download this
            file.
          </li>
          <li>
            The code of your website is public on GitHub and keeps old versions, so a CV you replace can still
            be found there.
          </li>
          <li>PDF is best. It looks the same on every phone and computer.</li>
          <li>One page is enough for a student.</li>
        </ul>
      </section>
    </>
  );
}
