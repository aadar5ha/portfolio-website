import { Glyph } from '../components/Glyph';
import { welcome } from '../data';

/** The greeting beside the first island. */
export function Welcome() {
  const { greeting, summary, availability, invite } = welcome;
  if (!greeting && !summary && !availability && !invite) return null;
  return (
    <div className="welcome">
      {greeting && <h2>{greeting}</h2>}
      {summary && <p>{summary}</p>}
      {availability && <p className="open-to">{availability}</p>}
      {invite && (
        <button
          type="button"
          className="invite"
          onClick={() => document.getElementById('checkpoint-1')!.focus()}
        >
          {invite}
          <Glyph name="down" />
        </button>
      )}
    </div>
  );
}
