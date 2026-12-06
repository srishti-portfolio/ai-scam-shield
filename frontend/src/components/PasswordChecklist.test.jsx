import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PasswordChecklist } from './PasswordChecklist.jsx';

describe('PasswordChecklist', () => {
  it('says in text which rules are met', () => {
    render(<PasswordChecklist id="rules" password="Abcdefgh" />);
    const list = screen.getByRole('list', { name: 'Password requirements' });
    expect(list).toHaveAttribute('id', 'rules');

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('At least 8 characters(met)');
    expect(items[0]).toHaveClass('is-met');
    expect(items[3]).toHaveTextContent('One number(not met)');
    expect(items[3]).not.toHaveClass('is-met');
  });
});
