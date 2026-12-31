import { useState } from 'react';
import { CONTACT, LINK } from '../../cms/schema';
import { useStore } from '../store';
import { Form } from '../fields';
import { Arrows, Confirm, moved } from '../ui';
import { Head } from './shared';

export function ContactPage() {
  const { content, edit } = useStore();
  const links = content.contact.links;
  const [drop, setDrop] = useState<number | null>(null);
  return (
    <>
      <Head title="Contact and social links">Only what you enter here is published.</Head>
      <Form
        fields={CONTACT}
        value={content.contact}
        onChange={(k, v) =>
          edit((c) => {
            Object.assign(c.contact, { [k]: v });
          })
        }
      />
      <section>
        <h2>Links</h2>
        {!links.length && (
          <p className="soft">No links yet. Add GitHub, LinkedIn, a personal website or anything else.</p>
        )}
        {links.map((l, i) => (
          <div className="card" key={l.id}>
            <Form
              fields={LINK}
              value={l}
              onChange={(k, v) =>
                edit((c) => {
                  Object.assign(c.contact.links[i], { [k]: v });
                })
              }
            />
            <div className="actions">
              <Arrows
                name={l.label || 'link'}
                first={!i}
                last={i === links.length - 1}
                onMove={(d) =>
                  edit((c) => {
                    c.contact.links = moved(c.contact.links, i, d);
                  })
                }
              />
              <button type="button" className="plain" onClick={() => setDrop(i)}>
                Delete
              </button>
            </div>
          </div>
        ))}
        {links.length < 20 && (
          <button
            type="button"
            className="plain"
            onClick={() =>
              edit((c) => {
                c.contact.links.push({ id: crypto.randomUUID().slice(0, 8), label: '', url: null });
              })
            }
          >
            Add a link
          </button>
        )}
      </section>
      {drop !== null && (
        <Confirm
          title="Delete this link?"
          yes="Delete"
          danger
          onNo={() => setDrop(null)}
          onYes={() => {
            edit((c) => {
              c.contact.links.splice(drop, 1);
            });
            setDrop(null);
          }}
        >
          <p>{links[drop].label || 'This link'} will leave your draft.</p>
        </Confirm>
      )}
    </>
  );
}
