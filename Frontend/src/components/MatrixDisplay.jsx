import React from 'react';

/**
 * Hardware Diffuser Simulation (8x8 WS2812B inside 80x80x40mm blue PLA enclosure
 * with a 1.25mm dead-front diffuser):
 * - Diffuser ON: blue PLA gradient, sky-blue border glow, blurred LEDs with double box-shadow
 * - Diffuser OFF (Raw Pixels): dark PCB (#070b14), crisp circular LEDs without blur
 * - Brightness scaling: opacity = Math.max(0.25, brightness / 100)
 */
export function MatrixDisplay({
  pixels = [],
  diffuserOn = true,
  brightness = 80,
  sizeClass = 'w-full max-w-[320px] aspect-square',
  className = '',
}) {
  const opacity = Math.max(0.25, Math.min(1, Number(brightness ?? 80) / 100));

  const containerStyle = diffuserOn
    ? {
        boxShadow:
          '0 0 28px rgba(14, 165, 233, 0.22), inset 0 1px 0 rgba(125, 211, 252, 0.22)',
      }
    : {
        boxShadow: 'inset 0 2px 12px rgba(0, 0, 0, 0.65)',
      };

  return (
    <div
      className={`${sizeClass} mx-auto rounded-2xl p-3 sm:p-4 transition-all duration-300 border ${
        diffuserOn
          ? 'bg-gradient-to-br from-[#0b4f8c] via-[#073a6b] to-[#05294d] border-sky-400/50 dark:border-sky-400/45'
          : 'bg-[#070b14] border-slate-300/60 dark:border-slate-800'
      } ${className}`}
      style={containerStyle}
      role="img"
      aria-label="8x8 LED matrix preview"
    >
      <div className="grid grid-cols-8 grid-rows-8 gap-1.5 sm:gap-2 w-full h-full">
        {Array.from({ length: 64 }, (_, idx) => {
          const color = pixels[idx] || '';
          const isLit = Boolean(color && color.toLowerCase() !== '#000000');

          const pixelStyle = isLit
            ? diffuserOn
              ? {
                  backgroundColor: color,
                  opacity,
                  filter: 'blur(1.2px)',
                  boxShadow: `0 0 14px ${color}, 0 0 6px ${color}`,
                }
              : {
                  backgroundColor: color,
                  opacity,
                  boxShadow: `0 0 6px ${color}80`,
                }
            : diffuserOn
              ? {
                  backgroundColor: 'rgba(15, 23, 42, 0.35)',
                }
              : {
                  backgroundColor: '#111827',
                };

          return (
            <div
              key={idx}
              className="w-full h-full rounded-full transition-all duration-150"
              style={pixelStyle}
            />
          );
        })}
      </div>
    </div>
  );
}
