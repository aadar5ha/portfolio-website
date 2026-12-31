/** Short words in small boxes: tools, topics, skills. */
export const Tags = ({ of: names }: { of: string[] }) => (
  <ul className="tags">
    {names.map((name) => (
      <li key={name}>{name}</li>
    ))}
  </ul>
);
