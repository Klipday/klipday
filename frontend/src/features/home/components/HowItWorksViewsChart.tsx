import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  HOW_IT_WORKS_CHART_BOX,
  HOW_IT_WORKS_CHART_DRAW_SECONDS,
  HOW_IT_WORKS_CHART_GRID_FRACTIONS,
  HOW_IT_WORKS_REWARD_DAILY_VIEWS,
} from '../constants/home.constants';
import type { HowItWorksVisualProps } from '../types';
import { BuildChartGeometry, FormatFullViews } from '../utils';

/**
 * The example clip's verified views over its first seven daily syncs, drawn as one line with a
 * soft fill. The line draws left to right and each day's marker appears as the line reaches it;
 * the last marker is the playhead red. It is an illustration, so the parent labels it "Contoh".
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered views chart.
 */
export function HowItWorksViewsChart({ className = '' }: HowItWorksVisualProps) {
  const isReducedMotion = useReducedMotion();
  const gradientId = useId();
  const { width, height, inset, headroom } = HOW_IT_WORKS_CHART_BOX;
  const geometry = BuildChartGeometry(HOW_IT_WORKS_REWARD_DAILY_VIEWS, width, height, inset, headroom);
  const finalViews = HOW_IT_WORKS_REWARD_DAILY_VIEWS[HOW_IT_WORKS_REWARD_DAILY_VIEWS.length - 1] ?? 0;
  const formattedFinalViews = FormatFullViews(finalViews);
  const chartLabel = `Contoh grafik views terverifikasi yang naik tiap hari selama 7 hari sampai ${formattedFinalViews}`;
  const lastPointIndex = geometry.points.length - 1;
  const plotHeight = height - inset * 2;
  const areaFill = `url(#${gradientId})`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`h-auto w-full overflow-visible ${className}`.trim()}
      role="img"
      aria-label={chartLabel}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {HOW_IT_WORKS_CHART_GRID_FRACTIONS.map((fraction) => {
        const guideY = inset + fraction * plotHeight;
        return (
          <line
            key={fraction}
            x1={inset}
            x2={width - inset}
            y1={guideY}
            y2={guideY}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}

      <motion.path
        d={geometry.areaPath}
        fill={areaFill}
        initial={isReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: HOW_IT_WORKS_CHART_DRAW_SECONDS * 0.4, duration: 0.8 }}
      />
      <motion.path
        d={geometry.linePath}
        fill="none"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={isReducedMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: HOW_IT_WORKS_CHART_DRAW_SECONDS, ease: [0.45, 0, 0.25, 1] }}
      />

      {geometry.points.map((point, index) => {
        const isLastPoint = index === lastPointIndex;
        const markerDelay = (index / lastPointIndex) * HOW_IT_WORKS_CHART_DRAW_SECONDS;
        return (
          <motion.circle
            key={`${point.x}-${point.y}`}
            cx={point.x}
            cy={point.y}
            r={isLastPoint ? 5 : 4}
            fill={isLastPoint ? '#E11D48' : '#18181b'}
            stroke={isLastPoint ? '#ffffff' : 'rgba(255,255,255,0.85)'}
            strokeWidth={2}
            initial={isReducedMotion ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: markerDelay, type: 'spring', stiffness: 500, damping: 22 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          />
        );
      })}
    </svg>
  );
}
