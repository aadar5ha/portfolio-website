import { CHECKPOINT, ISLAND_NAMES, SECTION_NAMES, WELCOME, type SectionId } from '../../cms/schema';
import { useStore } from '../store';
import { Form } from '../fields';
import { Arrows, moved, Switch } from '../ui';
import { Head } from './shared';

export function MapPage() {
  const { content, edit } = useStore();
  const points = content.map.checkpoints;
  let island = -1;
  return (
    <>
      <Head title="Map navigation">
        The path visits the visible checkpoints from top to bottom. Hidden ones leave the map, and the path
        becomes shorter.
      </Head>
      <section>
        <h2>Welcome text</h2>
        <p className="soft">Shown above the first island.</p>
        <Form
          fields={WELCOME}
          value={content.map.welcome}
          onChange={(k, v) =>
            edit((c) => {
              Object.assign(c.map.welcome, { [k]: v });
            })
          }
        />
      </section>
      <section>
        <h2>Checkpoints</h2>
        {points.map((p, i) => {
          if (p.visible) island++;
          return (
            <div className={`card${p.visible ? '' : ' off'}`} key={p.id}>
              <div className="card-top">
                <strong>{p.visible ? `${island + 1}. ${ISLAND_NAMES[island]}` : 'Hidden'}</strong>
                <span className="actions">
                  <Switch
                    on={p.visible}
                    label={`Show ${p.title} on the map`}
                    onChange={(v) =>
                      edit((c) => {
                        c.map.checkpoints[i].visible = v;
                      })
                    }
                  />
                  <Arrows
                    name={p.title}
                    first={!i}
                    last={i === points.length - 1}
                    onMove={(d) =>
                      edit((c) => {
                        c.map.checkpoints = moved(c.map.checkpoints, i, d);
                      })
                    }
                  />
                </span>
              </div>
              <div className="field">
                <label htmlFor={`sec${i}`}>Content in this popup</label>
                <select
                  id={`sec${i}`}
                  value={p.id}
                  onChange={(e) =>
                    edit((c) => {
                      const to = c.map.checkpoints.findIndex((x) => x.id === e.target.value);
                      const l = c.map.checkpoints;
                      [l[i], l[to]] = [l[to], l[i]];
                    })
                  }
                >
                  {(Object.keys(SECTION_NAMES) as SectionId[]).map((s) => (
                    <option key={s} value={s}>
                      {SECTION_NAMES[s]}
                    </option>
                  ))}
                </select>
                <p className="help">Choosing another section swaps the two checkpoints.</p>
              </div>
              <Form
                fields={CHECKPOINT}
                value={p}
                onChange={(k, v) =>
                  edit((c) => {
                    Object.assign(c.map.checkpoints[i], { [k]: v });
                  })
                }
              />
            </div>
          );
        })}
      </section>
    </>
  );
}
