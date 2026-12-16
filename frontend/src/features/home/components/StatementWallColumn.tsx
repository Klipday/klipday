import { motion, useTransform } from 'framer-motion';
import { STATEMENT_WALL_DRIFT_PX } from '../constants/home.constants';
import type { StatementWallColumnProps } from '../types';

/**
 * A column of the dimmed clip wall behind the statement. Neighbouring columns drift in opposite
 * directions with scroll, like several feeds running at once. The images repeat so the column
 * stays taller than the viewport even after the wall is tilted.
 *
 * @param props - Column images, section scroll progress, and drift direction.
 * @returns The rendered wall column.
 */
export function StatementWallColumn({ images, progress, direction }: StatementWallColumnProps) {
  const driftDistance = STATEMENT_WALL_DRIFT_PX * direction;
  const y = useTransform(progress, [0, 1], [-driftDistance, driftDistance]);
  const columnStyle = { y };
  const repeatedImages = [...images, ...images];

  return (
    <motion.div className="flex min-w-0 flex-1 flex-col gap-4" style={columnStyle}>
      {repeatedImages.map((imageSrc, index) => {
        const imageKey = `${imageSrc}-${index}`;
        return (
          <img
            key={imageKey}
            src={imageSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="aspect-[9/16] w-full rounded-2xl object-cover"
          />
        );
      })}
    </motion.div>
  );
}
