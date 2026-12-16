import type { ChartGeometry, ChartPoint } from '../types';

/**
 * Lays out a single-series line chart in an SVG box: one point per value from left to right,
 * a zero baseline at the bottom, and headroom above the highest value so the last marker
 * never touches the top edge.
 *
 * @param values - The series, oldest first; needs at least two values.
 * @param width - Width of the SVG box.
 * @param height - Height of the SVG box.
 * @param inset - Space kept clear on every side, so markers are not cut off.
 * @param headroom - Top of the scale as a multiple of the highest value.
 * @returns Point positions, the line path, the filled area path and the baseline position.
 */
export function BuildChartGeometry(
  values: readonly number[],
  width: number,
  height: number,
  inset: number,
  headroom: number
): ChartGeometry {
  const highestValue = Math.max(...values);
  const scaleTop = highestValue * headroom;
  const plotWidth = width - inset * 2;
  const plotHeight = height - inset * 2;
  const lastIndex = Math.max(values.length - 1, 1);
  const baselineY = inset + plotHeight;

  const points = values.map((value, index) => {
    const point: ChartPoint = {
      x: inset + (index / lastIndex) * plotWidth,
      y: inset + (1 - value / scaleTop) * plotHeight,
    };
    return point;
  });

  const lineSegments = points.map((point, index) => {
    const command = index === 0 ? 'M' : 'L';
    const segment = `${command}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    return segment;
  });
  const linePath = lineSegments.join(' ');
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const areaPath =
    firstPoint && lastPoint
      ? `${linePath} L${lastPoint.x.toFixed(1)} ${baselineY} L${firstPoint.x.toFixed(1)} ${baselineY} Z`
      : '';

  const geometry: ChartGeometry = { points, linePath, areaPath, baselineY };
  return geometry;
}
