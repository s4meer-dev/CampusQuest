// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import CampusBanner from './CampusBanner';

afterEach(cleanup);

describe('CampusBanner', () => {
  it('renders the decorative sprite, heading, and banner copy', () => {
    const { container } = render(
      <CampusBanner icon="/compass.png" title="Interactive Campus Map">
        Explore IIIT Allahabad and Jhalwa spots.
      </CampusBanner>,
    );

    expect(screen.getByRole('heading', { name: 'Interactive Campus Map' })).toBeInTheDocument();
    expect(screen.getByText('Explore IIIT Allahabad and Jhalwa spots.')).toBeInTheDocument();

    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/compass.png');
    expect(img).toHaveAttribute('alt', '');
  });
});
