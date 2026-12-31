import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { goodEmail, goodUrl } from '../cms/content';
import type { Field } from '../cms/schema';
import { Markdown } from '../src/components/Markdown';
import { api, ApiError, fileUrl, isImage, upload } from './api';
import { useStore } from './store';

/** Asks before anything that removes work. Escape and the first button both mean "no". */
export function Confirm({
  title,
  children,
  yes,
  danger,
  onYes,
  onNo,
}: {
  title: string;
  children: ReactNode;
  yes: string;
  danger?: boolean;
  onYes: () => void;
  onNo: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    box.current!.showModal();
  }, []);
  return (
    <dialog
      ref={box}
      className="confirm"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onNo();
      }}
    >
      <h2 id={id}>{title}</h2>
      <div className="stack">{children}</div>
      <div className="actions">
        <button type="button" className="plain" onClick={onNo}>
          Cancel
        </button>
        <button type="button" className={danger ? 'danger' : 'main'} onClick={onYes}>
          {yes}
        </button>
      </div>
    </dialog>
  );
}
export const Arrows = ({
  name,
  first,
  last,
  onMove,
}: {
  name: string;
  first: boolean;
  last: boolean;
  onMove: (d: -1 | 1) => void;
}) => (
  <span className="arrows">
    <button
      type="button"
      className="icon"
      disabled={first}
      onClick={() => onMove(-1)}
      aria-label={`Move ${name} up`}
    >
      <svg viewBox="0 0 20 20">
        <path d="M5 12l5-5 5 5" />
      </svg>
    </button>
    <button
      type="button"
      className="icon"
      disabled={last}
      onClick={() => onMove(1)}
      aria-label={`Move ${name} down`}
    >
      <svg viewBox="0 0 20 20">
        <path d="M5 8l5 5 5-5" />
      </svg>
    </button>
  </span>
);
export const Switch = ({
  on,
  label,
  onChange,
}: {
  on: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    className="switch"
    onClick={() => onChange(!on)}
  >
    <i />
  </button>
);

type Set = (v: unknown) => void;
interface Input {
  field: Field;
  value: unknown;
  set: Set;
  id: string;
  describedby?: string;
}

function Long({ field, value, set, id, describedby }: Input) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [look, setLook] = useState(false);
  const text = (value as string) ?? '';
  const wrap = (a: string, b = a, fallback = 'text') => {
    const t = box.current!;
    const s = t.selectionStart;
    const e = t.selectionEnd;
    const mid = text.slice(s, e) || fallback;
    set(text.slice(0, s) + a + mid + b + text.slice(e));
    requestAnimationFrame(() => {
      t.focus();
      t.setSelectionRange(s + a.length, s + a.length + mid.length);
    });
  };
  const lines = () => {
    const t = box.current!;
    const s = text.lastIndexOf('\n', t.selectionStart - 1) + 1;
    const e = t.selectionEnd;
    set(
      text.slice(0, s) +
        (text.slice(s, e) || 'item')
          .split('\n')
          .map((l) => `- ${l}`)
          .join('\n') +
        text.slice(e),
    );
  };
  return (
    <div className="long">
      <div className="bar">
        {!look && (
          <>
            <button type="button" onClick={() => wrap('**')} aria-label="Bold">
              <b>B</b>
            </button>
            <button type="button" onClick={() => wrap('*')} aria-label="Italic">
              <em>I</em>
            </button>
            <button type="button" onClick={lines}>
              List
            </button>
            <button type="button" onClick={() => wrap('[', '](https://)', 'link text')}>
              Link
            </button>
          </>
        )}
        <button type="button" className="look" aria-pressed={look} onClick={() => setLook(!look)}>
          {look ? 'Edit' : 'Preview'}
        </button>
      </div>
      {look ? (
        <div className="looked stack">
          {text ? <Markdown text={text} /> : <p className="soft">Nothing written yet.</p>}
        </div>
      ) : (
        <textarea
          ref={box}
          id={id}
          aria-describedby={describedby}
          rows={7}
          maxLength={field.max}
          value={text}
          onChange={(e) => set(e.target.value || null)}
        />
      )}
    </div>
  );
}
function Tags({ value, set, id, describedby }: Input) {
  const tags = (value as string[]) ?? [];
  const [text, setText] = useState('');
  const add = () => {
    const more = text
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t && !tags.includes(t));
    if (more.length) set([...tags, ...new Set(more)]);
    setText('');
  };
  return (
    <div className="tags">
      {tags.map((t) => (
        <span key={t} className="tag">
          {t}
          <button type="button" onClick={() => set(tags.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        aria-describedby={describedby}
        value={text}
        maxLength={60}
        placeholder="Type, then press Enter"
        onChange={(e) => setText(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add();
          }
          if (e.key === 'Backspace' && !text && tags.length) set(tags.slice(0, -1));
        }}
      />
    </div>
  );
}
function UploadButton({
  id,
  accept,
  label,
  onDone,
  multiple,
  describedby,
}: {
  id: string;
  accept: string;
  label: string;
  multiple?: boolean;
  describedby?: string;
  onDone: (path: string) => void;
}) {
  const { addFile, tell } = useStore();
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    setBusy(true);
    tell(null);
    for (const f of Array.from(files ?? []))
      if (accept === PAPERS && !/\.(pdf|docx)$/i.test(f.name))
        tell({ kind: 'bad', text: `${f.name} is not a PDF or DOCX file.` });
      else
        try {
          const s = await upload(f);
          addFile(s);
          onDone(`uploads/${s.id}`);
        } catch (e) {
          tell({
            kind: 'bad',
            text: `${f.name}: ${e instanceof ApiError ? e.message : 'the upload failed.'}`,
          });
        }
    setBusy(false);
  };
  return (
    <label className="upload plain" data-busy={busy || undefined}>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={busy}
        aria-describedby={describedby}
        onChange={(e) => {
          void pick(e.target.files).then(() => {
            e.target.value = '';
          });
        }}
      />
      {busy ? 'Uploading…' : label}
    </label>
  );
}
const IMAGES = 'image/png,image/jpeg,image/webp';
const ANY = `${IMAGES},.pdf,.docx`;
const PAPERS = '.pdf,.docx';
function File({ field, value, set, id, describedby }: Input) {
  const { state } = useStore();
  const v = value as string | null;
  const info = v && state.files.find((f) => `uploads/${f.id}` === v);
  return (
    <div className="file">
      {v &&
        (isImage(v) ? (
          <a href={fileUrl(v)} target="_blank" rel="noopener">
            <img src={fileUrl(v)} alt="Current file" />
          </a>
        ) : (
          <a className="doc" href={fileUrl(v)} target="_blank" rel="noopener">
            {info ? info.name : v.replace(/^.*\//, '')}
          </a>
        ))}
      <div className="actions">
        <UploadButton
          id={id}
          describedby={describedby}
          accept={{ image: IMAGES, document: PAPERS }[field.type as string] ?? ANY}
          label={v ? 'Replace' : field.type === 'image' ? 'Upload image' : 'Upload file'}
          onDone={set}
        />
        {v && (
          <button type="button" className="plain" onClick={() => set(null)}>
            Remove
          </button>
        )}
      </div>
      <p className="help">
        {field.type === 'image'
          ? 'PNG, JPG or WebP.'
          : field.type === 'document'
            ? 'PDF or DOCX up to 10 MB.'
            : 'PDF or DOCX up to 10 MB, or an image.'}{' '}
        It stays private until you publish{field.type === 'document' ? '' : ' an entry that uses it'}.
      </p>
    </div>
  );
}
function Gallery({ value, set, id }: Input) {
  const list = (value as { file: string; alt: string }[]) ?? [];
  const now = useRef(list);
  now.current = list;
  return (
    <div className="stack">
      {list.map((g, i) => (
        <div className="shot" key={g.file}>
          <img src={fileUrl(g.file)} alt="" />
          <input
            aria-label={`Description of screenshot ${i + 1}`}
            placeholder="What the image shows"
            maxLength={200}
            value={g.alt}
            onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
          />
          <Arrows
            name={`screenshot ${i + 1}`}
            first={!i}
            last={i === list.length - 1}
            onMove={(d) => set(moved(list, i, d))}
          />
          <button
            type="button"
            className="icon"
            aria-label={`Remove screenshot ${i + 1}`}
            onClick={() => set(list.filter((_, j) => j !== i))}
          >
            ×
          </button>
        </div>
      ))}
      {list.length < 12 && (
        <div>
          <UploadButton
            id={id}
            multiple
            accept={IMAGES}
            label="Add screenshots"
            onDone={(file) => {
              now.current = [...now.current, { file, alt: '' }];
              set(now.current);
            }}
          />
        </div>
      )}
    </div>
  );
}
function Url({ field, value, set, id, describedby }: Input) {
  const [state, setState] = useState<{ kind: 'good' | 'bad'; text: string } | 'busy' | null>(null);
  const v = (value as string) ?? '';
  const check = async () => {
    setState('busy');
    try {
      const { status } = await api<{ status: number }>('POST', 'link', { url: v });
      setState(
        status >= 200 && status < 400
          ? { kind: 'good', text: 'This link works.' }
          : status === 404 || status === 410 || !status
            ? {
                kind: 'bad',
                text: status ? 'This page does not exist (404).' : 'This address does not answer.',
              }
            : {
                kind: 'bad',
                text: `The site answered with code ${status}. Some sites, such as LinkedIn, block checks: open it yourself to be sure.`,
              },
      );
    } catch (e) {
      setState({ kind: 'bad', text: (e as Error).message });
    }
  };
  return (
    <>
      <div className="row">
        <input
          id={id}
          aria-describedby={describedby}
          type="url"
          inputMode="url"
          maxLength={500}
          placeholder={field.placeholder}
          value={v}
          onChange={(e) => {
            set(e.target.value || null);
            setState(null);
          }}
        />
        {v && goodUrl(v) && (
          <button type="button" className="plain" disabled={state === 'busy'} onClick={() => void check()}>
            {state === 'busy' ? 'Checking…' : 'Check'}
          </button>
        )}
      </div>
      {state && state !== 'busy' && (
        <p className={`says ${state.kind}`} role="status">
          {state.text}
        </p>
      )}
    </>
  );
}

/** One labelled input, chosen by the field's type in cms/schema.ts. */
function FieldInput({ field: f, value, set }: { field: Field; value: unknown; set: Set }) {
  const id = useId();
  const { content } = useStore();
  const [touched, setTouched] = useState(false);
  const help = f.help ? `${id}h` : undefined;
  const text = (value as string) ?? '';
  const p = { field: f, value, set, id, describedby: help };
  const wrong =
    f.required && !text
      ? 'This is needed before you can publish.'
      : f.type === 'url' && text && !goodUrl(text)
        ? 'Use a full address that starts with https://'
        : f.type === 'email' && text && !goodEmail(text)
          ? 'This is not a valid email address.'
          : null;
  if (f.type === 'toggle')
    return (
      <div className="field toggle">
        <Switch on={f.key === 'visible' ? value !== false : !!value} label={f.label} onChange={set} />
        <div>
          <span>{f.label}</span>
          {f.help && <p className="help">{f.help}</p>}
        </div>
      </div>
    );
  if (f.type === 'projects') {
    const ids = (value as string[]) ?? [];
    return (
      <fieldset className="field">
        <legend>{f.label}</legend>
        {content.projects.length ? (
          <div className="checks">
            {content.projects.map((x) => (
              <label key={x.id}>
                <input
                  type="checkbox"
                  checked={ids.includes(x.id)}
                  onChange={() => set(ids.includes(x.id) ? ids.filter((i) => i !== x.id) : [...ids, x.id])}
                />
                {x.name || 'Untitled project'}
              </label>
            ))}
          </div>
        ) : (
          <p className="help">Add a project first.</p>
        )}
      </fieldset>
    );
  }
  return (
    <div className={`field${f.half ? ' half' : ''}`} onBlur={() => setTouched(true)}>
      <label htmlFor={id}>
        {f.label}
        {!f.required && !['select'].includes(f.type) && <small>Optional</small>}
      </label>
      {f.type === 'long' ? (
        <Long {...p} />
      ) : f.type === 'tags' ? (
        <Tags {...p} />
      ) : ['image', 'file', 'document'].includes(f.type) ? (
        <File {...p} />
      ) : f.type === 'gallery' ? (
        <Gallery {...p} />
      ) : f.type === 'url' ? (
        <Url {...p} />
      ) : f.type === 'select' ? (
        <select id={id} aria-describedby={help} value={text} onChange={(e) => set(e.target.value)}>
          {f.options!.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      ) : f.type === 'percent' ? (
        <input
          id={id}
          aria-describedby={help}
          type="number"
          inputMode="numeric"
          min={1}
          max={100}
          step={5}
          placeholder="40"
          value={(value as number) ?? ''}
          onChange={(e) =>
            set(e.target.value ? Math.max(1, Math.min(100, Math.round(Number(e.target.value)))) : null)
          }
        />
      ) : f.type === 'year' ? (
        <input
          id={id}
          aria-describedby={help}
          type="number"
          inputMode="numeric"
          min={1950}
          max={2100}
          placeholder="2026"
          value={(value as number) ?? ''}
          onChange={(e) => set(e.target.value ? Number(e.target.value) : null)}
        />
      ) : (
        <input
          id={id}
          aria-describedby={help}
          type={f.type === 'month' ? 'month' : f.type === 'email' ? 'email' : 'text'}
          maxLength={f.max}
          placeholder={f.placeholder}
          value={text}
          onChange={(e) => set(e.target.value || (f.required ? '' : null))}
        />
      )}
      {f.help && (
        <p className="help" id={help}>
          {f.help}
        </p>
      )}
      {touched && wrong && (
        <p className="says bad" role="alert">
          {wrong}
        </p>
      )}
    </div>
  );
}
export const Form = <T extends object>({
  fields,
  value,
  onChange,
}: {
  fields: Field[];
  value: T;
  onChange: (key: string, v: unknown) => void;
}) => (
  <div className="form">
    {fields.map((f) => (
      <FieldInput
        key={f.key}
        field={f}
        value={(value as Record<string, unknown>)[f.key]}
        set={(v) => onChange(f.key, v)}
      />
    ))}
  </div>
);
export const moved = <T,>(l: T[], i: number, d: number): T[] => {
  const o = [...l];
  [o[i], o[i + d]] = [o[i + d], o[i]];
  return o;
};
