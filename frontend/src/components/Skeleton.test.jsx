import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  ListSkeleton,
  PageSkeleton,
  ReportSkeleton,
  Skeleton,
  SkeletonGroup,
  SkeletonText,
} from './Skeleton.jsx';

describe('Skeleton loaders', () => {
  it('draws a hidden shape with the given size', () => {
    const { container } = render(<Skeleton width="50%" height="2rem" radius="4px" className="x" />);
    const shape = container.firstChild;
    expect(shape).toHaveAttribute('aria-hidden', 'true');
    expect(shape).toHaveClass('skeleton', 'x');
    expect(shape.style).toMatchObject({ width: '50%', height: '2rem', borderRadius: '4px' });
  });

  it('announces a group once as loading', () => {
    render(
      <SkeletonGroup>
        <Skeleton />
      </SkeletonGroup>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('makes the last text line shorter', () => {
    const { container } = render(<SkeletonText lines={3} />);
    const lines = container.querySelectorAll('.skeleton');
    expect(lines).toHaveLength(3);
    expect(lines[2]).toHaveStyle({ width: '60%' });
  });

  it.each([
    ['report', ReportSkeleton, 'Analysing… this can take a few seconds.'],
    ['list', () => <ListSkeleton rows={2} label="Loading history…" />, 'Loading history…'],
    ['page', PageSkeleton, 'Loading page…'],
  ])('the %s skeleton announces what is loading', (_, Component, label) => {
    render(<Component />);
    expect(screen.getByRole('status')).toHaveTextContent(label);
  });

  it('draws the requested number of list rows', () => {
    const { container } = render(<ListSkeleton rows={2} />);
    expect(container.querySelectorAll('.list-skeleton__row')).toHaveLength(2);
  });
});
