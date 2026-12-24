import type QRCode from 'qrcode';
import type { QrOptions } from './options.ts';
export type QrShape = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  color: string;
};
export function qrShapes(modules: QRCode.BitMatrix, options: QrOptions): QrShape[] {
  const shapes: QrShape[] = [],
    size = modules.size;
  const finder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (!modules.data[y * size + x] || finder(x, y)) continue;
      // Timing, alignment and format modules remain square and full-size.
      const style = modules.isReserved(y, x) ? 'square' : options.module_style;
      const inset = style === 'dots' ? 0.04 : style === 'dashes' ? 0.03 : 0;
      const vertical = style === 'dashes' ? 0.18 : inset;
      shapes.push({
        x: x + inset,
        y: y + vertical,
        width: 1 - inset * 2,
        height: 1 - vertical * 2,
        radius:
          style === 'dots' ? 0.46 : style === 'rounded' ? 0.22 : style === 'dashes' ? 0.16 : 0,
        color: options.color,
      });
    }
  const color = options.corner_color === 'same' ? options.color : options.corner_color;
  for (const [x, y] of [
    [0, 0],
    [size - 7, 0],
    [0, size - 7],
  ]) {
    const round = options.corner_style === 'rounded';
    shapes.push({ x, y, width: 7, height: 7, radius: round ? 1.3 : 0, color });
    shapes.push({
      x: x + 1,
      y: y + 1,
      width: 5,
      height: 5,
      radius: round ? 0.8 : 0,
      color: options.background,
    });
    shapes.push({ x: x + 2, y: y + 2, width: 3, height: 3, radius: round ? 0.5 : 0, color });
  }
  return shapes;
}
export function shapePath({ width: w, height: h, radius: r }: QrShape) {
  return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
}
