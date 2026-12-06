import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { analysisApi } from '../api/services.js';
import { CHECK_TYPES } from '../constants.js';
import { buildReport, rejectWith, renderWithProviders } from '../test/helpers.jsx';
import HomePage from './HomePage.jsx';

vi.mock('../api/services.js', () => ({ analysisApi: { analyze: vi.fn() } }));

const analyse = (user) => user.click(screen.getByRole('button', { name: 'Analyse now' }));

beforeEach(() => {
  vi.mocked(analysisApi.analyze).mockReset();
});

describe('HomePage', () => {
  it('welcomes the user by first name with the four checks and a decorative backdrop', () => {
    renderWithProviders(<HomePage />);
    expect(document.title).toBe('Home · AI Scam Shield');
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome, Asha!' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByRole('radio', { name: /Email analysis/ })).toBeChecked();
    expect(screen.getByTestId('cyber-backdrop')).toHaveAttribute('aria-hidden', 'true');
  });

  it('asks for content before analysing', async () => {
    const user = userEvent.setup();
    renderWithProviders(<HomePage />);
    await analyse(user);

    const input = screen.getByRole('textbox', { name: 'Email content' });
    expect(input).toHaveFocus();
    expect(input).toHaveAccessibleDescription(/Add the email content you want to check\./);
    expect(analysisApi.analyze).not.toHaveBeenCalled();

    await user.type(input, 'x');
    expect(input).toBeValid();
  });

  it('shows a skeleton while analysing and then the four-part report', async () => {
    const user = userEvent.setup();
    let finish;
    analysisApi.analyze.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    renderWithProviders(<HomePage />);

    await user.click(screen.getByRole('radio', { name: /Link scanning/ }));
    await user.type(screen.getByRole('textbox', { name: 'Link' }), '  amaz0n-rewards.xyz  ');
    await analyse(user);

    expect(analysisApi.analyze).toHaveBeenCalledWith({
      kind: 'link',
      content: 'amaz0n-rewards.xyz',
    });
    expect(screen.getByRole('button', { name: 'Analysing…' })).toBeDisabled();
    expect(screen.getByText('Analysing… this can take a few seconds.')).toBeInTheDocument();

    finish({ id: '1', kind: 'link', result: buildReport() });
    expect(await screen.findByRole('heading', { name: 'Detect threat' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your result' })).toHaveFocus();
    expect(screen.getByRole('heading', { name: 'Empower everyone' })).toBeInTheDocument();
  });

  it('shows the error when the analysis fails', async () => {
    const user = userEvent.setup();
    analysisApi.analyze.mockImplementation(rejectWith(new ApiError(429, 'Too many checks.')));
    renderWithProviders(<HomePage />);

    await user.click(screen.getByRole('button', { name: 'Try a sample' }));
    await analyse(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many checks.');
  });

  it('clears the input and result when switching check type', async () => {
    const user = userEvent.setup();
    analysisApi.analyze.mockResolvedValue({ id: '1', result: buildReport() });
    renderWithProviders(<HomePage />);

    await user.click(screen.getByRole('button', { name: 'Try a sample' }));
    expect(screen.getByRole('textbox')).toHaveValue(CHECK_TYPES[0].sample);
    await analyse(user);
    await screen.findByRole('heading', { name: 'Detect threat' });

    await user.click(screen.getByRole('radio', { name: /Website check/ }));
    expect(screen.getByRole('textbox', { name: 'Website address' })).toHaveValue('');
    expect(screen.queryByRole('heading', { name: 'Detect threat' })).not.toBeInTheDocument();
  });
});
