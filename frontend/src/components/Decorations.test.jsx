import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CyberBackdrop, CyberStrip } from './Decorations.jsx';

describe('CyberBackdrop', () => {
  it('scatters decorative icons hidden from assistive technology', () => {
    render(<CyberBackdrop />);
    const backdrop = screen.getByTestId('cyber-backdrop');
    expect(backdrop).toHaveAttribute('aria-hidden', 'true');
    expect(backdrop.querySelectorAll('svg')).toHaveLength(10);
  });
});

describe('CyberStrip', () => {
  it('draws the requested number of icons at the chosen placement', () => {
    render(<CyberStrip placement="bottom" count={4} />);
    const strip = screen.getByTestId('cyber-strip');
    expect(strip).toHaveClass('cyber-strip--bottom');
    expect(strip).toHaveAttribute('aria-hidden', 'true');
    expect(strip.querySelectorAll('svg')).toHaveLength(4);
  });

  it('defaults to seven icons at the top', () => {
    render(<CyberStrip />);
    const strip = screen.getByTestId('cyber-strip');
    expect(strip).toHaveClass('cyber-strip--top');
    expect(strip.querySelectorAll('svg')).toHaveLength(7);
  });
});
