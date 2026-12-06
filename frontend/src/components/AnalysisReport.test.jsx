import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildReport } from '../test/helpers.jsx';
import { AnalysisReport } from './AnalysisReport.jsx';

describe('AnalysisReport', () => {
  it('shows the four parts: detect, explain, prevent and empower', () => {
    render(<AnalysisReport report={buildReport()} />);
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Detect threat',
      'Explain clearly',
      'Prevent scams',
      'Empower everyone',
    ]);
  });

  it('gives the verdict, score, summary and threat type', () => {
    render(<AnalysisReport report={buildReport()} />);
    expect(screen.getByText('Dangerous')).toBeInTheDocument();
    expect(screen.getByText('88/100')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Risk score' })).toHaveAttribute(
      'aria-valuetext',
      '88 out of 100, Dangerous',
    );
    expect(screen.getByText(/pretends to be your bank/)).toBeInTheDocument();
    expect(screen.getByText('Phishing')).toBeInTheDocument();
  });

  it('explains each red flag with its evidence', () => {
    render(<AnalysisReport report={buildReport()} />);
    const flags = screen.getByRole('region', { name: 'Explain clearly' });
    expect(within(flags).getByText('Urgent deadline')).toBeInTheDocument();
    expect(within(flags).getByText('within 24 hours')).toBeInTheDocument();
    expect(within(flags).getByText(/rush you/)).toBeInTheDocument();
  });

  it('lists the prevention steps in order, the tip and where the result came from', () => {
    render(<AnalysisReport report={buildReport()} />);
    const steps = within(screen.getByRole('region', { name: 'Prevent scams' })).getAllByRole(
      'listitem',
    );
    expect(steps.map((step) => step.textContent)).toEqual([
      'Do not click the link.',
      'Call your bank on the number on your card.',
    ]);
    expect(screen.getByText('Banks never ask for your OTP.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy tip to share' })).toBeInTheDocument();
    expect(screen.getByText(/Analysed by Google Gemini/)).toBeInTheDocument();
  });

  it('handles a safe result, a flag without evidence and an unknown threat label', () => {
    const report = buildReport({
      detect: { level: 'safe', score: 5, threatType: 'something_new', summary: 'Looks fine.' },
      explain: { redFlags: [{ title: 'Minor', evidence: '', explanation: 'Small thing.' }] },
    });
    const { container, rerender } = render(<AnalysisReport report={report} headingLevel={4} />);
    expect(screen.getByText('Looks safe')).toBeInTheDocument();
    expect(screen.getByText('something_new')).toBeInTheDocument();
    expect(container.querySelector('blockquote')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(4);

    rerender(<AnalysisReport report={{ ...report, explain: { redFlags: [] } }} />);
    expect(screen.getByText('No red flags were found.')).toBeInTheDocument();
  });
});
