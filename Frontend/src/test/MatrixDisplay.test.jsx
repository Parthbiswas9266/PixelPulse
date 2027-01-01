import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MatrixDisplay } from '../components/MatrixDisplay';
import { createEmptyFrame } from '../utils/matrixPatterns';

describe('MatrixDisplay', () => {
  it('renders 64 pixels in Diffuser ON mode with blur and scaled opacity', () => {
    const pixels = createEmptyFrame();
    pixels[0] = '#38bdf8';
    pixels[63] = '#f43f5e';

    const { getByRole } = render(
      <MatrixDisplay pixels={pixels} diffuserOn={true} brightness={80} />
    );

    const matrix = getByRole('img', { name: /8x8 led matrix preview/i });
    const cells = matrix.querySelectorAll('.grid > div');
    expect(cells).toHaveLength(64);

    // Lit pixel has diffuser blur + scaled opacity
    expect(cells[0].style.filter).toContain('blur(1.2px)');
    expect(cells[0].style.opacity).toBe('0.8');
    // Unlit pixel uses diffuser dead-front dark tint
    expect(cells[1].style.backgroundColor).toBe('rgba(15, 23, 42, 0.35)');
  });

  it('renders 64 pixels in Raw Pixels (Diffuser OFF) mode without blur', () => {
    const pixels = createEmptyFrame();
    pixels[10] = '#22c55e';

    const { getByRole } = render(
      <MatrixDisplay pixels={pixels} diffuserOn={false} brightness={10} />
    );

    const matrix = getByRole('img', { name: /8x8 led matrix preview/i });
    expect(matrix.className).toContain('bg-[#070b14]');

    const cells = matrix.querySelectorAll('.grid > div');
    expect(cells).toHaveLength(64);
    expect(cells[10].style.filter).toBe('');
    // Minimum visibility floor: Math.max(0.25, 10 / 100) === 0.25
    expect(cells[10].style.opacity).toBe('0.25');
  });
});
