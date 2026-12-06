import { checkPassword } from '../utils/passwordPolicy.js';
import { CheckIcon, CrossIcon } from './icons.jsx';

/**
 * Live list of password rules. Each rule says "met" or "not met" in text,
 * so the state does not rely on colour or icons alone.
 */
export function PasswordChecklist({ id, password }) {
  return (
    <ul id={id} className="password-checklist" aria-label="Password requirements">
      {checkPassword(password).map(({ id: ruleId, label, met }) => (
        <li key={ruleId} className={met ? 'is-met' : undefined}>
          {met ? <CheckIcon size={16} /> : <CrossIcon size={16} />}
          <span>{label}</span>
          <span className="visually-hidden">{met ? '(met)' : '(not met)'}</span>
        </li>
      ))}
    </ul>
  );
}
