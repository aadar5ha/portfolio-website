import { PROFILE } from '../../cms/schema';
import { useStore } from '../store';
import { Form } from '../fields';
import { Head } from './shared';

export function ProfilePage() {
  const { content, edit } = useStore();
  return (
    <>
      <Head title="Profile">
        Leave anything you do not want to share empty. Empty fields never appear on the website.
      </Head>
      <Form
        fields={PROFILE}
        value={content.profile}
        onChange={(k, v) =>
          edit((c) => {
            Object.assign(c.profile, { [k]: v });
          })
        }
      />
    </>
  );
}
