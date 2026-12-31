import { profile } from '../data';

/** A terminal line: who and where, then the command. It is scenery, so screen readers skip it. */
export const Prompt = ({ run }: { run?: string }) => (
  <span className="prompt" aria-hidden="true">
    <span className="who">{profile.displayName}@portfolio:</span>
    <span className="where">~$</span>
    {run && (
      <>
        {' '}
        <b>{run}</b>
      </>
    )}
  </span>
);
