// Draws the year card on a canvas, so what you see is exactly the image you share.
// 4:5, the tallest shape that social feeds show without cropping.
export const CARD = { width: 1080, height: 1350 } as const;

export interface CardContent {
  brand: string;
  year: string;
  title: string;
  line: string;
  stats: { value: string; label: string }[];
  footer: string;
}

/** Break text into lines that fit; words that are too long alone (or Korean without spaces) break anywhere. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= max) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (line && ctx.measureText(line + ch).width > max) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  return line ? [...lines, line] : lines;
}

export async function drawCard(canvas: HTMLCanvasElement, c: CardContent, stillWanted: () => boolean) {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const sans = getComputedStyle(document.body).fontFamily;
  const text = [c.brand, c.year, c.title, c.line, c.footer, ...c.stats.flatMap((s) => [s.value, s.label])].join("");
  // Web fonts load per character range, so ask for exactly what is drawn.
  await Promise.all([`900 80px ${sans}`, `500 40px ${sans}`].map((f) => document.fonts.load(f, text))).catch(() => {});
  const ctx = canvas.getContext("2d");
  if (!ctx || !stillWanted()) return;

  const { width: W, height: H } = CARD;
  const PAD = 88;
  const inner = W - PAD * 2;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = v("--ink");
  ctx.fillRect(0, 0, W, H);

  // A low sun, like the weather on the site.
  ctx.fillStyle = v("--accent-bg");
  ctx.beginPath();
  ctx.arc(W - 70, 90, 180, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `700 36px ${sans}`;
  ctx.fillText(c.brand, PAD, 130);
  ctx.fillStyle = v("--ink-muted");
  ctx.fillText(c.year, PAD, 184);

  let y = 350;
  ctx.fillStyle = v("--on-ink");
  ctx.font = `900 92px ${sans}`;
  for (const l of wrap(ctx, c.title, inner)) {
    ctx.fillText(l, PAD, y);
    y += 106;
  }
  ctx.font = `500 42px ${sans}`;
  ctx.fillStyle = v("--ink-muted");
  y -= 24;
  for (const l of wrap(ctx, c.line, inner)) {
    ctx.fillText(l, PAD, y);
    y += 58;
  }

  // Rows share the space that is left above the footer.
  const bottom = H - 130;
  const row = Math.min(140, (bottom - y - 10) / Math.max(1, c.stats.length));
  y = bottom - row * c.stats.length;
  for (const s of c.stats) {
    ctx.fillStyle = v("--ink-line");
    ctx.fillRect(PAD, y, inner, 2);
    const base = y + row / 2 + 20;
    ctx.fillStyle = v("--accent-bg");
    ctx.textAlign = "right";
    ctx.font = `900 60px ${sans}`;
    const valueWidth = Math.min(ctx.measureText(s.value).width, inner * 0.55);
    ctx.fillText(s.value, W - PAD, base, inner * 0.55);
    ctx.textAlign = "left";
    ctx.fillStyle = v("--on-ink");
    ctx.font = `500 38px ${sans}`;
    ctx.fillText(s.label, PAD, base - 5, inner - valueWidth - 32);
    y += row;
  }

  ctx.fillStyle = v("--ink-muted");
  ctx.font = `500 28px ${sans}`;
  ctx.fillText(c.footer, PAD, H - 62);
  ctx.textAlign = "right";
  ctx.fillText(location.host, W - PAD, H - 62);
  ctx.textAlign = "left";
}
