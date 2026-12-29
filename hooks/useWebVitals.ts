/**
 * Core Web Vitals observer: LCP and CLS.
 * In dev, logs to console. If gtag is available, sends to analytics.
 */

import { useEffect } from 'react';

type ReportCallback = (metric: { name: string; value: number; id?: string }) => void;

function report(metric: { name: string; value: number; id?: string }) {
  if (import.meta.env.DEV) {
    console.log('[Web Vitals]', metric.name, metric.value, metric.id ?? '');
  }
  if (typeof window !== 'undefined' && (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag) {
    const gtag = (window as unknown as { gtag: (...args: unknown[]) => void }).gtag;
    gtag('event', metric.name, {
      event_category: 'Web Vitals',
      event_label: metric.id ?? '',
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      non_interaction: true,
    });
  }
}

export function useWebVitals(onReport?: ReportCallback) {
  useEffect(() => {
    const callback: ReportCallback = (metric) => {
      report(metric);
      onReport?.(metric);
    };

    // LCP
    let lcpValue = 0;
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1] as PerformanceEntry & { renderTime?: number; loadTime?: number; id?: string };
      if (last && 'renderTime' in last) {
        lcpValue = last.renderTime || last.loadTime || 0;
        callback({ name: 'LCP', value: lcpValue, id: last.id });
      }
    });
    try {
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      // LCP not supported
    }

    // CLS
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value: number }>) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      }
      callback({ name: 'CLS', value: clsValue });
    });
    try {
      clsObserver.observe({ type: 'layout-shift', buffered: true });
    } catch {
      // CLS not supported
    }

    return () => {
      lcpObserver.disconnect();
      clsObserver.disconnect();
    };
  }, [onReport]);
}
