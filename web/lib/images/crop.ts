export function cropGeometry(
  width: number,
  height: number,
  rotation: number,
  viewportWidth: number,
  viewportHeight: number,
  zoom: number,
  x: number,
  y: number,
) {
  const swapped = rotation % 180 !== 0;
  const rotatedWidth = swapped ? height : width;
  const rotatedHeight = swapped ? width : height;
  const scale =
    Math.max(viewportWidth / rotatedWidth, viewportHeight / rotatedHeight) * Math.max(1, zoom);
  const limitX = Math.max(0, (rotatedWidth * scale - viewportWidth) / 2);
  const limitY = Math.max(0, (rotatedHeight * scale - viewportHeight) / 2);
  return {
    scale,
    x: Math.max(-limitX, Math.min(limitX, x)),
    y: Math.max(-limitY, Math.min(limitY, y)),
  };
}
