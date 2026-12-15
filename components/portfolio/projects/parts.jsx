'use client';

import { Fragment, useEffect, useState } from 'react';
import Image from 'next/image';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Github,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Maximize2,
  X,
  Image as ImageIcon,
} from 'lucide-react';

/* The interface is a single dark HUD theme now. `theme` is still accepted so
   callers can keep their existing props, but it no longer branches styling. */

/**
 * ProjectImage
 * A framed HUD viewport. Renders a real screenshot when `src` is set, and
 * otherwise an honest empty display slot (grid + icon + label) — never a fake
 * mockup of a screen that does not exist.
 */
export function ProjectImage({
  src,
  alt,
  label,
  aspect = '16 / 9',
  scanlines = true,
  sizes = '100vw',
  className = '',
}) {
  return (
    <div
      className={`hud-corners group relative w-full overflow-hidden border border-hud-line-strong bg-white/[0.015] ${className}`}
      style={{ aspectRatio: aspect }}
    >
      {src ? (
        <>
          <Image
            src={src}
            alt={alt || label || 'Project image'}
            fill
            sizes={sizes}
            loading="lazy"
            className="object-contain"
          />
          {/* scan overlay keeps screenshots inside the interface language */}
          {scanlines && (
            <div aria-hidden className="pointer-events-none absolute inset-0 hud-scanlines opacity-30" />
          )}
        </>
      ) : (
        <>
          <div aria-hidden className="absolute inset-0 hud-grid" />
          <div aria-hidden className="pointer-events-none absolute inset-0 hud-scanlines opacity-40" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-ink-mute">
            <ImageIcon className="h-7 w-7 opacity-60" strokeWidth={1.3} aria-hidden />
            {label && <span className="hud-label">{label}</span>}
          </div>
        </>
      )}

      {/* corner readout */}
      {label && src && (
        <span className="absolute left-3 top-3 border border-hud-line-strong bg-void/70 px-2 py-1 font-hud text-[10px] uppercase tracking-[0.2em] text-ink-dim backdrop-blur-sm">
          {label}
        </span>
      )}
    </div>
  );
}

/** '1901 / 837' -> 2.271 (grid fr weight). */
function aspectRatio(aspect) {
  const [w, h] = aspect.split('/').map(Number);
  return (w / h).toFixed(3);
}

/**
 * ImageSequence — images shown as a left-to-right process (Before -> Change ->
 * After). Column widths follow each image's native aspect ratio so all frames
 * share one height without cropping; stacks with downward arrows on mobile.
 */
export function ImageSequence({ images, sizes = '(max-width: 640px) 100vw, 30vw' }) {
  return (
    <div
      className="grid items-center gap-3 sm:[grid-template-columns:var(--seq-cols)]"
      style={{ '--seq-cols': images.map((im) => `${aspectRatio(im.aspect)}fr`).join(' auto ') }}
    >
      {images.map((im, i) => (
        <Fragment key={im.label}>
          {i > 0 && (
            <ArrowRight aria-hidden className="mx-auto h-4 w-4 rotate-90 text-hud opacity-70 sm:rotate-0" />
          )}
          <ProjectImage src={im.src} label={im.label} alt={im.alt} aspect={im.aspect} sizes={sizes} />
        </Fragment>
      ))}
    </div>
  );
}

/**
 * ProjectGallery — browsable screenshots for a mission.
 * Prev / next controls, an image counter, a thumbnail strip and a fullscreen
 * inspector (Radix dialog, same pattern as the certificate viewer). Images keep
 * their native aspect ratio (object-contain, never cropped). Keyboard: Left /
 * Right arrows switch images while the gallery has focus.
 */
export function ProjectGallery({ images, title, sizes = '(max-width: 1023px) 100vw, 60vw' }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const n = images.length;
  const go = (d) => setI((c) => (c + d + n) % n);
  const cur = images[i];
  const counter = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;

  // Lenis drives wheel scrolling itself; pause it while the viewer is open.
  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    return () => window.__lenis?.start();
  }, [open]);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    }
  };

  const navBtn =
    'flex h-9 w-9 flex-none items-center justify-center border border-hud-line-strong text-ink-dim transition-colors hover:border-hud hover:text-ink focus-visible:border-hud';

  return (
    <div role="group" aria-roledescription="carousel" aria-label={`${title} screenshots`} onKeyDown={onKeyDown}>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            aria-label={`Inspect screenshot fullscreen: ${cur.label}`}
            className="group/shot relative block w-full text-left"
          >
            <ProjectImage src={cur.src} alt={cur.alt} label={cur.label} aspect={cur.aspect} sizes={sizes} />
            <span
              aria-hidden
              className="absolute bottom-3 right-3 flex items-center gap-1.5 border border-hud-line-strong bg-void/70 px-2 py-1 font-hud text-[10px] uppercase tracking-[0.2em] text-ink-dim opacity-0 backdrop-blur-sm transition-opacity group-hover/shot:opacity-100 group-focus-visible/shot:opacity-100 max-md:opacity-100"
            >
              <Maximize2 className="h-3 w-3" /> Inspect
            </span>
          </button>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay className="vault-overlay fixed inset-0 z-[80] bg-void/90" />
          <Dialog.Content
            onKeyDown={onKeyDown}
            className="vault-dialog fixed left-1/2 top-1/2 z-[90] w-[min(1400px,96vw)] -translate-x-1/2 -translate-y-1/2 outline-none"
          >
            <div className="hud-corners hud-panel relative bg-deep">
              <div className="flex items-center justify-between gap-3 border-b border-hud-line-strong px-4 py-3 md:px-5">
                <Dialog.Title className="hud-label hud-label-accent truncate">
                  {title} · {cur.label}
                </Dialog.Title>
                <Dialog.Close
                  aria-label="Close screenshot viewer"
                  className={navBtn}
                >
                  <X className="h-4 w-4" aria-hidden />
                </Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">{cur.alt}</Dialog.Description>
              <div className="relative mx-auto w-full" style={{ aspectRatio: cur.aspect, maxHeight: '76vh' }}>
                <Image src={cur.src} alt={cur.alt} fill sizes="96vw" className="object-contain" />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-hud-line-strong px-4 py-3 md:px-5">
                <button type="button" onClick={() => go(-1)} aria-label="Previous screenshot" className={navBtn}>
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                </button>
                <span className="hud-label" aria-live="polite">
                  {counter}
                </span>
                <button type="button" onClick={() => go(1)} aria-label="Next screenshot" className={navBtn}>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* controls */}
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label="Previous screenshot" className={navBtn}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </button>
        <span className="hud-label hud-label-accent min-w-[4.5rem] text-center" aria-live="polite">
          {counter}
        </span>
        <button type="button" onClick={() => go(1)} aria-label="Next screenshot" className={navBtn}>
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
        <span className="hud-label ml-auto hidden truncate sm:block">{cur.label}</span>
      </div>

      {/* thumbnails */}
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(72px,128px))] gap-2">
        {images.map((im, k) => (
          <li key={im.src}>
            <button
              type="button"
              onClick={() => setI(k)}
              aria-label={`Show screenshot ${k + 1}: ${im.label}`}
              aria-current={k === i || undefined}
              className={`relative block w-full overflow-hidden border transition-colors ${
                k === i ? 'border-hud' : 'border-hud-line-strong hover:border-hud/60'
              }`}
              style={{ aspectRatio: '16 / 9' }}
            >
              <Image
                src={im.src}
                alt=""
                fill
                sizes="(max-width: 640px) 20vw, 120px"
                className={`object-cover object-top transition-opacity ${k === i ? 'opacity-100' : 'opacity-55 hover:opacity-90'}`}
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** FlowSteps — a compact horizontal pipeline (wraps on narrow screens). */
export function FlowSteps({ steps, label }) {
  return (
    <div>
      {label && <p className="hud-label">{label}</p>}
      <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2.5">
        {steps.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            {i > 0 && <ChevronRight aria-hidden className="h-3.5 w-3.5 flex-none text-hud opacity-70" />}
            <span className="border border-hud/30 bg-hud/[0.06] px-2.5 py-1.5 font-hud text-[10px] font-semibold uppercase tracking-[0.12em] text-ink md:text-[11px]">
              {s}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** External project links (GitHub / Live Demo), safely opened in a new tab. */
export function ProjectLinks({ links }) {
  return (
    <div className="flex flex-wrap gap-3">
      {links.map((l) => {
        const isGh = l.kind === 'github';
        const Icon = isGh ? Github : ArrowUpRight;
        return (
          <a
            key={l.href}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${l.label} — opens in a new tab`}
            className={isGh ? 'hud-btn' : 'hud-btn-ghost'}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {l.label}
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        );
      })}
    </div>
  );
}

/** Non-ranked technology tags (no proficiency, no percentages). */
export function TechTags({ items, label = 'Tech Stack' }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="hud-label">{label}</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {items.map((x) => (
          <li
            key={x}
            tabIndex={0}
            className="cursor-default border border-hud-line-strong bg-white/[0.02] px-3 py-1.5 font-hud text-[11px] uppercase tracking-[0.1em] text-ink-dim outline-none transition-all duration-300 hover:-translate-y-0.5 hover:border-hud hover:bg-hud/10 hover:text-ink focus-visible:-translate-y-0.5 focus-visible:border-hud"
          >
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Bullet list for a project's technical approach / concepts. */
export function BulletList({ items, label }) {
  return (
    <div>
      {label && <p className="hud-label">{label}</p>}
      <ul className="mt-4 space-y-3">
        {items.map((it) => (
          <li key={it} className="flex gap-3 text-[15px] leading-relaxed text-ink-dim md:text-base">
            <span aria-hidden className="mt-2.5 h-px w-4 flex-none bg-hud opacity-70" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
