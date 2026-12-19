// Bulletuin background: a canvas field of monospace glyphs crossed by diagonal
// beams. Ported from the GlyphBeams Framer component without its React shell.

export type GlyphBeamsOptions = {
  characters?: string;
  fontSize?: number;
  spacing?: number;
  baseOpacity?: number;
  beamOpacity?: number;
  angle?: number;
  beamWidth?: number;
  beamGap?: number;
  speed?: number;
  scramble?: number;
  color?: string;
};

export type GlyphBeamsController = {
  dispose: () => void;
  setColor: (color: string) => void;
};

const DEFAULTS = {
  characters: ".:-=+*#%@",
  fontSize: 12,
  spacing: 1.6,
  baseOpacity: 0.05,
  beamOpacity: 0.22,
  angle: 35,
  beamWidth: 5,
  beamGap: 18,
  speed: 1,
  scramble: 1,
  color: "#cbe9d1",
};

// Cheap deterministic noise used for per-cell variation.
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// Mounts the animated glyph field on a canvas and returns controls for it.
export function mountGlyphBeams(
  canvas: HTMLCanvasElement,
  options: GlyphBeamsOptions = {},
): GlyphBeamsController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { dispose: () => {}, setColor: () => {} };
  }

  const settings = { ...DEFAULTS, ...options };
  const reduce =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  let cols = 0;
  let rows = 0;
  let cell = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let glyphs: number[] = [];
  let nextSwap: number[] = [];
  let time = 0;
  let last = performance.now();
  let frame = 0;
  let visible = !document.hidden;
  let color = settings.color;

  // Filters out whitespace so every cell renders a visible glyph.
  const charList = () => {
    const list = Array.from(settings.characters).filter(
      (char) => char.trim() !== "",
    );
    return list.length ? list : ["0", "1"];
  };

  // Recomputes the glyph grid for the current canvas size.
  const layout = () => {
    dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));

    cell = Math.max(6, settings.fontSize * settings.spacing);
    cols = Math.ceil(width / cell) + 1;
    rows = Math.ceil(height / cell) + 1;

    const count = cols * rows;
    const set = charList();
    glyphs = new Array<number>(count);
    nextSwap = new Array<number>(count);
    for (let i = 0; i < count; i++) {
      glyphs[i] = Math.floor(hash(i + 0.5) * set.length);
      nextSwap[i] = hash(i + 7.3) * 4;
    }
  };

  const offsets = new Map<string, number>();
  let offsetsKey = "";

  // Centers each glyph on its own outline so symbols sit level with letters.
  const offsetOf = (char: string, size: number) => {
    const cached = offsets.get(char);
    if (cached !== undefined) return cached;

    let dy: number;
    if (/[\p{L}\p{N}]/u.test(char)) {
      dy = size * 0.04;
    } else {
      const metrics = ctx.measureText(char);
      dy =
        (metrics.actualBoundingBoxAscent -
          metrics.actualBoundingBoxDescent) /
        2;
    }

    offsets.set(char, dy);
    return dy;
  };

  // Paints one frame of the glyph field and its beams.
  const draw = () => {
    const set = charList();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${settings.fontSize}px "Terminus", "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;

    const key = `${ctx.font}|${document.fonts?.check(ctx.font) ? 1 : 0}`;
    if (key !== offsetsKey) {
      offsets.clear();
      offsetsKey = key;
    }

    const angle = (settings.angle * Math.PI) / 180;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const period = Math.max(1, settings.beamWidth + settings.beamGap);
    const half = Math.max(0.5, settings.beamWidth / 2);
    const travel = time * settings.speed * 6;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const index = row * cols + col;
        const along = col * dx + row * dy + travel;

        // Primary beam band.
        let position = ((along % period) + period) % period;
        let distance = Math.min(position, period - position);
        let beam = Math.max(0, 1 - distance / half);

        // Secondary, wider band at golden-ratio spacing for an organic look.
        const second = period * 1.618;
        position = (((along * 0.8 + 3.7) % second) + second) % second;
        distance = Math.min(position, second - position);
        beam = Math.max(beam, 0.7 * Math.max(0, 1 - distance / (half * 0.7)));
        beam = beam * beam * (3 - 2 * beam);

        const jitter =
          0.55 + 0.45 * hash(index * 3.1 + Math.floor(time * 2 + hash(index) * 10));
        const intensity = beam * jitter;

        if (time >= nextSwap[index]) {
          glyphs[index] = Math.floor(Math.random() * set.length);
          const rate = settings.scramble * (0.3 + 4 * intensity);
          nextSwap[index] =
            time + (rate > 0 ? (0.2 + Math.random()) / rate : 1e9);
        }

        const alpha =
          settings.baseOpacity +
          (settings.beamOpacity - settings.baseOpacity) * intensity;
        if (alpha <= 0.01) continue;

        const x = col * cell + cell / 2;
        const y = row * cell + cell / 2;
        const char = set[glyphs[index] % set.length];

        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillText(char, x, y + offsetOf(char, settings.fontSize));
      }
    }

    ctx.globalAlpha = 1;
  };

  const loop = (now: number) => {
    const delta = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (visible) {
      time += delta;
      draw();
    }
    frame = requestAnimationFrame(loop);
  };

  layout();
  draw();

  const resizeObserver = new ResizeObserver(() => {
    layout();
    draw();
  });
  resizeObserver.observe(canvas);

  const onVisibility = () => {
    visible = !document.hidden;
    last = performance.now();
  };
  document.addEventListener("visibilitychange", onVisibility);
  document.fonts?.ready.then(() => draw());

  if (!reduce) frame = requestAnimationFrame(loop);

  return {
    dispose: () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    },
    setColor: (next: string) => {
      color = next;
      draw();
    },
  };
}
