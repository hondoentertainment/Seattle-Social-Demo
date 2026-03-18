import React, { useRef, useState, useCallback } from 'react';

const PULL_THRESHOLD = 80;

interface PullToRefreshProps {
  onRefresh: () => void | Promise<void>;
  children: React.ReactNode;
  refreshingLabel?: string;
  disabled?: boolean;
}

/**
 * Wraps content and triggers onRefresh when user pulls down (touch) past threshold.
 * Shows a brief "Refreshing…" indicator while refreshing.
 */
const PullToRefresh: React.FC<PullToRefreshProps> = ({
  onRefresh,
  children,
  refreshingLabel = 'Refreshing…',
  disabled = false,
}) => {
  const startY = useRef(0);
  const pullDistanceRef = useRef(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || isRefreshing) return;
      startY.current = e.touches[0].clientY;
      pullDistanceRef.current = 0;
      setPullDistance(0);
    },
    [disabled, isRefreshing]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || isRefreshing) return;
      const currentY = e.touches[0].clientY;
      const delta = currentY - startY.current;
      if (delta > 0) {
        const value = Math.min(delta, PULL_THRESHOLD * 1.2);
        pullDistanceRef.current = value;
        setPullDistance(value);
      }
    },
    [disabled, isRefreshing]
  );

  const handleTouchEnd = useCallback(() => {
    if (disabled || isRefreshing) return;
    const distance = pullDistanceRef.current;
    if (distance >= PULL_THRESHOLD) {
      setIsRefreshing(true);
      pullDistanceRef.current = 0;
      setPullDistance(0);
      const result = onRefresh();
      const p = typeof result?.then === 'function' ? result : Promise.resolve();
      p.finally(() => setIsRefreshing(false));
    } else {
      pullDistanceRef.current = 0;
      setPullDistance(0);
    }
  }, [disabled, isRefreshing, onRefresh]);

  return (
    <div
      className="relative"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {(isRefreshing || pullDistance > 0) && (
        <div
          className="flex justify-center py-3 text-sm text-slate-400 transition-opacity"
          style={{ opacity: isRefreshing ? 1 : Math.min(1, pullDistance / PULL_THRESHOLD) }}
        >
          {isRefreshing ? refreshingLabel : pullDistance >= PULL_THRESHOLD ? refreshingLabel : '↓ Pull to refresh'}
        </div>
      )}
      {children}
    </div>
  );
};

export default PullToRefresh;
