import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Eraser,
  PaintBucket,
  Play,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { MatrixDisplay } from './MatrixDisplay';
import {
  STUDIO_SWATCHES,
  cloneFrame,
  createEmptyFrame,
} from '../utils/matrixPatterns';

const MAX_FRAMES = 8;

export function PixelStudioTab({
  slots,
  initialSlotId,
  diffuserOn,
  onToggleDiffuser,
  brightness,
  aiQuotaLeft,
  isSandbox,
  onPushSlot,
  onGenerateAi,
  showToast,
}) {
  const [targetSlotId, setTargetSlotId] = useState(initialSlotId || 1);
  const [slotName, setSlotName] = useState(() => {
    const s = slots.find((item) => item.id === (initialSlotId || 1)) || slots[0];
    return s?.name || 'Custom Art';
  });
  const [frames, setFrames] = useState(() => {
    const s = slots.find((item) => item.id === (initialSlotId || 1)) || slots[0];
    return s ? s.frames.map(cloneFrame) : [createEmptyFrame()];
  });
  const [activeFrameIdx, setActiveFrameIdx] = useState(0);
  const [fps, setFps] = useState(() => {
    const s = slots.find((item) => item.id === (initialSlotId || 1)) || slots[0];
    return s?.fps || 3;
  });
  const [selectedColor, setSelectedColor] = useState('#38bdf8');
  const [tool, setTool] = useState('paint'); // 'paint' | 'eraser'
  const [isPlaying, setIsPlaying] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const isDrawingRef = useRef(false);

  const loadSlotIntoEditor = (id) => {
    const found = slots.find((item) => item.id === id);
    if (!found) return;
    setTargetSlotId(id);
    setSlotName(found.name);
    setFrames(found.frames.map(cloneFrame));
    setFps(found.fps || 3);
    setActiveFrameIdx(0);
    setIsPlaying(false);
  };

  // Playback timer
  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return undefined;
    const ms = Math.max(100, Math.round(1000 / Math.max(1, fps)));
    const id = window.setInterval(() => {
      setActiveFrameIdx((idx) => (idx + 1) % frames.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [isPlaying, fps, frames.length]);

  useEffect(() => {
    const stopDrawing = () => {
      isDrawingRef.current = false;
    };
    window.addEventListener('pointerup', stopDrawing);
    window.addEventListener('pointercancel', stopDrawing);
    return () => {
      window.removeEventListener('pointerup', stopDrawing);
      window.removeEventListener('pointercancel', stopDrawing);
    };
  }, []);

  const currentFrame = frames[activeFrameIdx] || createEmptyFrame();

  const applyPixel = (pixelIdx) => {
    if (pixelIdx < 0 || pixelIdx >= 64) return;
    const nextColor = tool === 'eraser' ? '' : selectedColor;
    setFrames((prev) =>
      prev.map((frame, fIdx) => {
        if (fIdx !== activeFrameIdx) return frame;
        if (frame[pixelIdx] === nextColor) return frame;
        const copy = cloneFrame(frame);
        copy[pixelIdx] = nextColor;
        return copy;
      })
    );
  };

  const handlePointerDown = (idx) => {
    setIsPlaying(false);
    isDrawingRef.current = true;
    applyPixel(idx);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cellIdx = el?.getAttribute?.('data-pixel-idx');
    if (cellIdx !== null && cellIdx !== undefined) {
      applyPixel(Number(cellIdx));
    }
  };

  const handleFill = () => {
    setIsPlaying(false);
    setFrames((prev) =>
      prev.map((frame, fIdx) =>
        fIdx === activeFrameIdx ? Array(64).fill(selectedColor) : frame
      )
    );
    showToast(`Filled Frame ${activeFrameIdx + 1}`);
  };

  const handleClear = () => {
    setIsPlaying(false);
    setFrames((prev) =>
      prev.map((frame, fIdx) =>
        fIdx === activeFrameIdx ? createEmptyFrame() : frame
      )
    );
    showToast(`Cleared Frame ${activeFrameIdx + 1}`);
  };

  const handleAddFrame = () => {
    if (frames.length >= MAX_FRAMES) {
      showToast(`Maximum ${MAX_FRAMES} frames per slot`, 'warning');
      return;
    }
    setFrames((prev) => [...prev, createEmptyFrame()]);
    setActiveFrameIdx(frames.length);
  };

  const handleDuplicateFrame = () => {
    if (frames.length >= MAX_FRAMES) {
      showToast(`Maximum ${MAX_FRAMES} frames per slot`, 'warning');
      return;
    }
    const copy = cloneFrame(currentFrame);
    setFrames((prev) => {
      const next = [...prev];
      next.splice(activeFrameIdx + 1, 0, copy);
      return next;
    });
    setActiveFrameIdx((i) => i + 1);
  };

  const handleDeleteFrame = () => {
    if (frames.length <= 1) {
      showToast('At least 1 frame is required', 'warning');
      return;
    }
    setIsPlaying(false);
    setFrames((prev) => prev.filter((_, i) => i !== activeFrameIdx));
    setActiveFrameIdx((i) => Math.max(0, i - 1));
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      showToast('Enter a prompt like "green alien", "rain cloud", or "rocket".', 'warning');
      return;
    }
    setGenerating(true);
    const result = await onGenerateAi(trimmed);
    setGenerating(false);
    if (result) {
      setFrames(result.frames.slice(0, MAX_FRAMES).map(cloneFrame));
      setFps(result.fps || 3);
      setSlotName(result.name || trimmed.slice(0, 18));
      setActiveFrameIdx(0);
      setIsPlaying(true);
    }
  };

  const handlePush = () => {
    onPushSlot({
      slotId: targetSlotId,
      name: slotName,
      fps,
      frames,
    });
  };

  const fpsSliderPct = ((fps - 1) / 9) * 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Card — 8x8 Interactive Canvas */}
      <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-tight">
              8×8 Interactive Canvas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Click or drag to paint pixels on Frame {activeFrameIdx + 1}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTool((t) => (t === 'eraser' ? 'paint' : 'eraser'))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                tool === 'eraser'
                  ? 'border-[#0284c7] bg-sky-50 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1120] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              Eraser
            </button>
            <button
              type="button"
              onClick={handleFill}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-[#0b1120] dark:text-slate-200 dark:hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer"
            >
              <PaintBucket className="w-3.5 h-3.5" />
              Fill
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-[#0b1120] dark:text-slate-200 dark:hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Native color picker + 12 swatches */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <label
            title="Custom color picker"
            className="w-10 h-7 rounded-md border border-slate-300 dark:border-slate-600 overflow-hidden cursor-pointer shrink-0 block"
            style={{ backgroundColor: selectedColor }}
          >
            <input
              type="color"
              value={selectedColor}
              onChange={(e) => {
                setSelectedColor(e.target.value);
                setTool('paint');
              }}
              className="sr-only"
              aria-label="Pick custom pixel color"
            />
          </label>

          {STUDIO_SWATCHES.map((swatch) => {
            const active = tool === 'paint' && selectedColor.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                onClick={() => {
                  setSelectedColor(swatch);
                  setTool('paint');
                }}
                aria-label={`Select color ${swatch}`}
                className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                  active
                    ? 'scale-110 ring-2 ring-[#0284c7] ring-offset-2 ring-offset-white dark:ring-offset-[#111827] border-white'
                    : 'border-slate-300/80 dark:border-slate-600 hover:scale-105'
                }`}
                style={{ backgroundColor: swatch }}
              />
            );
          })}
        </div>

        {/* Interactive 8x8 Canvas Grid */}
        <div
          className="w-full max-w-[390px] aspect-square mx-auto rounded-2xl bg-[#070b14] border border-slate-300/70 dark:border-slate-800 p-2.5 sm:p-3.5 shadow-inner touch-none select-none"
          onPointerMove={handlePointerMove}
        >
          <div className="grid grid-cols-8 grid-rows-8 gap-1.5 w-full h-full">
            {currentFrame.map((color, idx) => {
              const isLit = Boolean(color);
              return (
                <button
                  key={idx}
                  type="button"
                  data-pixel-idx={idx}
                  onPointerDown={() => handlePointerDown(idx)}
                  aria-label={`Pixel ${Math.floor(idx / 8) + 1}, ${idx % 8 + 1}`}
                  className={`rounded-md sm:rounded-lg border transition-all cursor-crosshair ${
                    isLit
                      ? 'border-white/25'
                      : 'border-slate-800/80 bg-[#0d1526] hover:border-slate-600'
                  }`}
                  style={
                    isLit
                      ? {
                          backgroundColor: color,
                          boxShadow: `0 0 12px ${color}80`,
                        }
                      : undefined
                  }
                />
              );
            })}
          </div>
        </div>

        {/* Frame Timeline */}
        <div className="border-t border-slate-200 dark:border-slate-800 mt-6 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Frames ({frames.length}/{MAX_FRAMES})
            </span>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  FPS: <strong className="text-slate-900 dark:text-white">{fps}</strong>
                </span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value))}
                  aria-label="Animation FPS"
                  className="pp-slider w-20 sm:w-24"
                  style={{
                    background: `linear-gradient(to right, #0ea5e9 0%, #0ea5e9 ${fpsSliderPct}%, rgba(100,116,139,0.35) ${fpsSliderPct}%, rgba(100,116,139,0.35) 100%)`,
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0284c7] hover:bg-sky-600 text-white text-xs font-semibold shadow-sm shadow-sky-600/25 cursor-pointer transition-colors"
              >
                {isPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Stop
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {frames.map((_, idx) => {
              const active = idx === activeFrameIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveFrameIdx(idx);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0284c7] bg-sky-50 text-[#0284c7] dark:bg-sky-500/20 dark:text-sky-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1120] dark:text-slate-300'
                  }`}
                >
                  F{idx + 1}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleAddFrame}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
            <button
              type="button"
              onClick={handleDuplicateFrame}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1120] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              Dup
            </button>
            <button
              type="button"
              onClick={handleDeleteFrame}
              className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 cursor-pointer transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      </section>

      {/* Right Column */}
      <div className="lg:col-span-5 space-y-5">
        {/* Right Top — Hardware Preview & Push */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Hardware Preview
            </h2>
            <button
              type="button"
              onClick={onToggleDiffuser}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                diffuserOn
                  ? 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {diffuserOn ? 'Diffuser ON' : 'Raw Pixels'}
            </button>
          </div>

          <MatrixDisplay
            pixels={currentFrame}
            diffuserOn={diffuserOn}
            brightness={brightness}
            sizeClass="w-full max-w-[260px] aspect-square"
          />

          <div className="flex items-center gap-2.5 mt-5">
            <select
              value={targetSlotId}
              onChange={(e) => loadSlotIntoEditor(Number(e.target.value))}
              aria-label="Target animation slot"
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1120] text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50 cursor-pointer"
            >
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  Slot {slot.id}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handlePush}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-600 text-white text-sm font-semibold shadow-sm shadow-sky-600/30 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Push to PixelPulse</span>
            </button>
          </div>
        </section>

        {/* Right Bottom — AI Animation Generator */}
        <section className="rounded-2xl border border-sky-200/80 dark:border-sky-500/25 bg-[#fbfaf7] dark:bg-[#111827] p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-500 dark:text-sky-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                AI Animation Generator
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full border border-sky-200 dark:border-sky-500/40 bg-sky-50 dark:bg-sky-500/10 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
              {aiQuotaLeft} / 5 left today
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
            Powered by Gemini Flash via Supabase Edge Function
            {isSandbox ? ' (sandbox demo mode)' : ''}. Try{' '}
            <strong className="text-slate-700 dark:text-slate-200">"green alien"</strong>,{' '}
            <strong className="text-slate-700 dark:text-slate-200">"rain cloud"</strong>, or{' '}
            <strong className="text-slate-700 dark:text-slate-200">"rocket"</strong>.
          </p>

          <form onSubmit={handleGenerate} className="space-y-3">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., bouncing red heart..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1120] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
            <button
              type="submit"
              disabled={generating || aiQuotaLeft <= 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-sm font-semibold shadow-md shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-60"
            >
              <Sparkles className={`w-4 h-4 ${generating ? 'animate-pulse' : ''}`} />
              <span>{generating ? 'Generating...' : 'Generate Animation'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
