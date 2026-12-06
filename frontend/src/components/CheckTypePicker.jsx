import { CHECK_TYPES } from '../constants.js';
import { GlobeIcon, LinkIcon, MailIcon, MessageIcon } from './icons.jsx';

const CHECK_ICONS = { email: MailIcon, link: LinkIcon, website: GlobeIcon, message: MessageIcon };

/**
 * The four check types as a radio group styled as cards, so it works with
 * arrow keys and screen readers like any native radio group.
 *
 * @param {{ value: string, onChange: (kind: string) => void }} props
 */
export function CheckTypePicker({ value, onChange }) {
  return (
    <fieldset className="check-picker">
      <legend className="check-picker__legend">What would you like to check?</legend>
      <div className="check-picker__options">
        {CHECK_TYPES.map(({ id, label, description }) => {
          const Icon = CHECK_ICONS[id];
          return (
            <label key={id} className={`check-option ${value === id ? 'is-selected' : ''}`.trim()}>
              <input
                type="radio"
                name="check-kind"
                value={id}
                checked={value === id}
                onChange={() => onChange(id)}
                className="visually-hidden"
              />
              <Icon size={26} />
              <span className="check-option__label">{label}</span>
              <span className="check-option__description">{description}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
