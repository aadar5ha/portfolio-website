import { profile } from '../data';

/** A terminal line: who and where, the command, and what it does in plain words. It is scenery, so screen readers skip it. */
export const Prompt = ({ run, note }: { run?: string; note?: string }) => (
  <span className="prompt" aria-hidden="true">
    <span className="who">{profile.displayName}@portfolio:</span>
    <span className="where">~$</span>
    {run && (
      <>
        {' '}
        <b>{run}</b>
      </>
    )}
    {note && <i> # {note}</i>}
  </span>
);
