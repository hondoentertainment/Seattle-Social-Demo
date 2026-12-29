/**
 * Reports: create (event or user), list (admin), dismiss (admin).
 * Firestore collection "reports": { eventId?, userId?, reporterUid, reporterName?, category, reason?, createdAt }.
 */
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from './firebase';
import { demo, isDemoMode, saveDemo } from './demoStore';
import type { Report, ReportCategory } from '../types';

const REPORTS_COLLECTION = 'reports';

export interface CreateReportParams {
  reporterUid: string;
  reporterName?: string;
  category: ReportCategory;
  reason?: string;
  eventId?: string;
  userId?: string;
}

/** Create a report. Either eventId or userId must be set. */
export async function createReport(params: CreateReportParams): Promise<string> {
  const { reporterUid, reporterName, category, reason, eventId, userId } = params;
  if (!eventId && !userId) throw new Error('Either eventId or userId must be provided');
  if (isDemoMode) {
    const id = `report-${Date.now()}`;
    demo.reports.push({ id, ...params, createdAt: Date.now() });
    saveDemo();
    return id;
  }
  const ref = await addDoc(collection(db, REPORTS_COLLECTION), {
    eventId: eventId ?? null,
    userId: userId ?? null,
    reporterUid,
    reporterName: reporterName ?? null,
    category,
    reason: reason ?? null,
    createdAt: Date.now(),
  });
  return ref.id;
}

export interface ReportWithId extends Report {
  id: string;
}

/** List all reports (admin only). Ordered by createdAt desc. */
export async function getReports(): Promise<ReportWithId[]> {
  if (!db) return [];
  const q = query(
    collection(db, REPORTS_COLLECTION),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    const raw = data.createdAt;
    const createdAt = typeof raw === 'number' ? raw : (raw && typeof (raw as { toMillis?: () => number }).toMillis === 'function' ? (raw as { toMillis: () => number }).toMillis() : Date.now());
    return {
      id: d.id,
      eventId: data.eventId,
      userId: data.userId,
      reporterUid: data.reporterUid ?? '',
      reporterName: data.reporterName,
      category: (data.category as ReportCategory) ?? 'other',
      reason: data.reason,
      createdAt,
    };
  });
}

/** Dismiss (delete) a report. Admin only. */
export async function dismissReport(reportId: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  await deleteDoc(doc(db, REPORTS_COLLECTION, reportId));
}
