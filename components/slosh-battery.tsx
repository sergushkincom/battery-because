"use client";

/**
 * Volumetric battery with a sloshing liquid surface.
 * Own canvas implementation. A public level-meter demo was a visual idea only;
 * none of that component's code is used here.
 */

import { useEffect, useRef } from "react";

type Palette = {
  shell: string;
  shellHi: string;
  shellLo: string;
  well: string;
  wellLo: string;
  liquid: string;
  liquidHi: string;
  liquidLo: string;
  meniscus: string;
  tick: string;
  tickMajor: string;
  limit: string;
  terminal: string;
  cap: string;
};

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const dark = document.documentElement.classList.contains("dark");
  return {
    shell: dark ? "#2c263c" : "#c5bfd4",
    shellHi: dark ? "#4a4260" : "#f3f0f8",
    shellLo: dark ? "#100d18" : "#8d86a4",
    well: dark ? "#0c0a12" : "#b7b1c8",
    wellLo: dark ? "#07060c" : "#9a94ae",
    liquid: v("--charge") || (dark ? "#2cc1d6" : "#0e7490"),
    liquidHi: dark ? "#8ae8f4" : "#4eb4c6",
    liquidLo: dark ? "#0f6d7c" : "#084858",
    meniscus: dark ? "#e7fbfe" : "#f3fcfd",
    tick: v("--muted-foreground") || "#5c5772",
    tickMajor: v("--foreground") || "#16131f",
    limit: v("--accent") || "#c2410c",
    terminal: dark ? "#433c58" : "#b0aac2",
    cap: dark ? "#9a93b4" : "#5f5878",
  };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function mix(a: string, b: string, t: number): string {
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return a;
  const ch = (i: number) => Math.round(pa[i] + (pb[i] - pa[i]) * t);
  return `rgb(${ch(0)} ${ch(1)} ${ch(2)})`;
}

function parse(color: string): [number, number, number] | null {
  const hex = color.trim();
  if (hex.startsWith("#") && (hex.length === 7 || hex.length === 4)) {
    const raw = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
    return [parseInt(raw.slice(1, 3), 16), parseInt(raw.slice(3, 5), 16), parseInt(raw.slice(5, 7), 16)];
  }
  const rgb = hex.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return null;
}

export function SloshBattery({
  socPct,
  powerKw,
  socMinPct,
  socMaxPct,
  label,
}: {
  socPct: number;
  powerKw: number;
  socMinPct: number;
  socMaxPct: number;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef(socPct);
  const power = useRef(powerKw);

  useEffect(() => {
    target.current = socPct;
    power.current = powerKw;
  }, [socPct, powerKw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let running = true;
    let level = target.current;
    let vel = 0;
    let amp = reduced.matches ? 0 : 1.4;
    let tilt = 0;
    let phase = 0;
    let last = performance.now();
    let prevTarget = target.current;
    let palette = readPalette();

    const theme = new MutationObserver(() => {
      palette = readPalette();
      if (reduced.matches) draw(performance.now());
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(box.width * dpr));
      const h = Math.max(1, Math.round(box.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      if (!running) return;
      resize();
      const dt = Math.min(0.032, Math.max(0.008, (now - last) / 1000));
      last = now;
      const goal = Math.max(0, Math.min(100, target.current));
      const still = reduced.matches;

      if (still) {
        level = goal;
        vel = 0;
        amp = 0;
        tilt = 0;
      } else {
        if (Math.abs(goal - prevTarget) > 0.35) {
          const jump = goal - prevTarget;
          amp = Math.min(7.5, amp + Math.abs(jump) * 0.18);
          tilt += Math.sign(jump) * Math.min(0.08, Math.abs(jump) * 0.006);
        }
        prevTarget = goal;
        const force = (goal - level) * 22;
        vel += force * dt;
        vel *= Math.pow(0.045, dt);
        level += vel * dt;
        if (level < 0) {
          level = 0;
          vel *= -0.28;
        }
        if (level > 100) {
          level = 100;
          vel *= -0.28;
        }
        const drive = Math.min(1, Math.abs(power.current) / 40_000);
        const wantAmp = 1.15 + Math.min(5.2, Math.abs(vel) * 0.22) + drive * 1.8;
        amp += (wantAmp - amp) * Math.min(1, dt * 6);
        const wantTilt = Math.max(-0.11, Math.min(0.11, vel * 0.012 + (power.current < 0 ? -0.018 : power.current > 0 ? 0.018 : 0)));
        tilt += (wantTilt - tilt) * Math.min(1, dt * 5);
        phase += dt * (1.7 + drive * 1.4);
      }

      paint(ctx, canvas, level, amp, tilt, phase, palette, socMinPct, socMaxPct);
      canvas.dataset.level = level.toFixed(2);
      canvas.dataset.motion = still ? "reduce" : "slosh";
      if (!still) raf = requestAnimationFrame(draw);
    };

    const onReduce = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (reduced.matches) draw(performance.now());
      else raf = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(() => {
      if (reduced.matches) draw(performance.now());
    });
    ro.observe(canvas);
    reduced.addEventListener("change", onReduce);
    raf = requestAnimationFrame(draw);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      theme.disconnect();
      reduced.removeEventListener("change", onReduce);
    };
  }, [socMinPct, socMaxPct]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      paint(ctx, canvas, socPct, 0, 0, 0, readPalette(), socMinPct, socMaxPct);
      canvas.dataset.level = socPct.toFixed(2);
      canvas.dataset.motion = "reduce";
    }
  }, [socPct, socMinPct, socMaxPct]);

  return (
    <div
      className="slosh-battery"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(socPct)}
      aria-valuetext={`${Math.round(socPct)} percent charged`}
      data-soc={Math.round(socPct)}
    >
      <canvas ref={canvasRef} className="slosh-battery-canvas" aria-hidden="true" />
    </div>
  );
}

function paint(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  level: number,
  amp: number,
  tilt: number,
  phase: number,
  palette: Palette,
  socMinPct: number,
  socMaxPct: number,
) {
  const cssW = canvas.clientWidth || 208;
  const cssH = canvas.clientHeight || 360;
  ctx.clearRect(0, 0, cssW, cssH);

  const termW = 52;
  const termH = 16;
  const bodyX = 16;
  const bodyY = 26;
  const bodyW = cssW - 58;
  const bodyH = cssH - 34;
  const radius = 8;
  const wellInset = 11;
  const wellX = bodyX + wellInset;
  const wellY = bodyY + wellInset;
  const wellW = bodyW - wellInset * 2;
  const wellH = bodyH - wellInset * 2;
  const wellR = 5;

  // Terminal, seated on the case.
  const termX = bodyX + bodyW / 2 - termW / 2;
  roundRect(ctx, termX, 7, termW, termH + 8, 3);
  ctx.fillStyle = palette.terminal;
  ctx.fill();
  ctx.fillStyle = palette.shellHi;
  ctx.fillRect(termX + 2, 9, 5, termH + 3);
  ctx.fillStyle = palette.cap;
  ctx.fillRect(termX + 10, 10, termW - 20, 3.5);

  // Case
  roundRect(ctx, bodyX, bodyY, bodyW, bodyH, radius);
  ctx.fillStyle = palette.shell;
  ctx.fill();

  ctx.save();
  roundRect(ctx, bodyX, bodyY, bodyW, bodyH, radius);
  ctx.clip();
  ctx.fillStyle = palette.shellHi;
  ctx.fillRect(bodyX, bodyY, 14, bodyH);
  ctx.fillStyle = mix(palette.shell, palette.shellHi, 0.45);
  ctx.fillRect(bodyX + 14, bodyY, 8, bodyH);
  ctx.fillStyle = palette.shellLo;
  ctx.fillRect(bodyX + bodyW - 16, bodyY, 16, bodyH);
  ctx.fillStyle = mix(palette.shell, palette.shellLo, 0.4);
  ctx.fillRect(bodyX + bodyW - 22, bodyY, 6, bodyH);
  ctx.restore();

  // Recessed well
  roundRect(ctx, wellX, wellY, wellW, wellH, wellR);
  ctx.fillStyle = palette.well;
  ctx.fill();
  ctx.save();
  roundRect(ctx, wellX, wellY, wellW, wellH, wellR);
  ctx.clip();
  ctx.fillStyle = mix(palette.well, palette.shellHi, 0.18);
  ctx.fillRect(wellX, wellY, 8, wellH);
  ctx.fillStyle = palette.wellLo;
  ctx.fillRect(wellX + wellW - 12, wellY, 12, wellH);
  ctx.fillStyle = mix(palette.wellLo, "#000000", 0.18);
  ctx.fillRect(wellX, wellY, wellW, 7);

  const fill = Math.max(0, Math.min(100, level)) / 100;
  const surface = wellY + wellH * (1 - fill);
  const cx = wellX + wellW / 2;

  const waveY = (x: number, lift: number, scale: number) => {
    const nx = (x - cx) / (wellW / 2);
    return (
      surface -
      lift +
      tilt * nx * 20 +
      amp * scale * Math.sin(x * 0.078 + phase) +
      amp * 0.42 * scale * Math.sin(x * 0.15 - phase * 1.35)
    );
  };

  const fillWave = (lift: number, scale: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(wellX, wellY + wellH);
    ctx.lineTo(wellX, waveY(wellX, lift, scale));
    for (let x = wellX; x <= wellX + wellW; x += 2) ctx.lineTo(x, waveY(x, lift, scale));
    ctx.lineTo(wellX + wellW, wellY + wellH);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  if (fill > 0.002) {
    fillWave(-1.4, 0.72, palette.liquidLo);
    fillWave(0, 1, palette.liquid);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wellX, wellY + wellH);
    ctx.lineTo(wellX, waveY(wellX, 0, 1));
    for (let x = wellX; x <= wellX + wellW; x += 2) ctx.lineTo(x, waveY(x, 0, 1));
    ctx.lineTo(wellX + wellW, wellY + wellH);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = mix(palette.liquid, palette.liquidHi, 0.62);
    ctx.fillRect(wellX, wellY, 10, wellH);
    ctx.fillStyle = mix(palette.liquid, palette.liquidLo, 0.5);
    ctx.fillRect(wellX + wellW - 12, wellY, 12, wellH);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(wellX, waveY(wellX, 0, 1));
    for (let x = wellX; x <= wellX + wellW; x += 2) ctx.lineTo(x, waveY(x, 0, 1));
    ctx.strokeStyle = palette.meniscus;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  for (const mark of [socMinPct, socMaxPct]) {
    const y = wellY + wellH * (1 - mark / 100);
    ctx.beginPath();
    ctx.moveTo(wellX + 5, y);
    ctx.lineTo(wellX + wellW - 5, y);
    ctx.strokeStyle = palette.limit;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  ctx.font = "11px 'IBM Plex Mono', ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (let pct = 0; pct <= 100; pct += 5) {
    const y = wellY + wellH * (1 - pct / 100);
    const major = pct % 25 === 0;
    ctx.beginPath();
    ctx.moveTo(bodyX + bodyW + 7, y);
    ctx.lineTo(bodyX + bodyW + (major ? 16 : 11), y);
    ctx.strokeStyle = major ? palette.tickMajor : palette.tick;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (major) {
      ctx.fillStyle = palette.tick;
      ctx.fillText(String(pct), bodyX + bodyW + 19, y);
    }
  }

  roundRect(ctx, wellX, wellY, wellW, wellH, wellR);
  ctx.strokeStyle = mix(palette.shellLo, "#000000", 0.15);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  roundRect(ctx, bodyX, bodyY, bodyW, bodyH, radius);
  ctx.strokeStyle = palette.shellLo;
  ctx.lineWidth = 1.35;
  ctx.stroke();
}
