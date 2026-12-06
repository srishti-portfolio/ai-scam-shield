import { toBlocks } from '../utils/text.js';

/**
 * Renders AI answers as real paragraphs and lists. Everything is rendered as
 * text, never as HTML, so a reply cannot inject markup into the page.
 */
export function FormattedText({ text }) {
  return (
    <div className="formatted-text">
      {toBlocks(text).map((block, index) =>
        block.type === 'list' ? (
          <ul key={index}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={index}>
            {block.lines.map((line, lineIndex) => (
              <span key={lineIndex}>
                {lineIndex > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
