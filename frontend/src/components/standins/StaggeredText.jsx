// Stand-in for React Bits Pro "Staggered Text". Original code, see ./README.md.

/** Reveals a line of text word by word. The animation is skipped for reduced motion. */
export default function StaggeredText({ text, as: Tag = 'p', delay = 90, className = '' }) {
  return (
    <Tag className={className} aria-label={text}>
      {text.split(' ').map((word, i) => (
        <span key={i} aria-hidden="true">
          <span className="stagger-word" style={{ animationDelay: `${120 + i * delay}ms` }}>
            {word}
          </span>{' '}
        </span>
      ))}
    </Tag>
  );
}
