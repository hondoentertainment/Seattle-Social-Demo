import React, { useCallback, useState } from 'react';
import { createEvent } from '../lib/events';
import type { Event } from '../types';
import type { Neighborhood } from '../types';
import { NEIGHBORHOODS, NEIGHBORHOOD_DEFAULT_COORDINATES, CATEGORIES } from '../constants';
import { COPY } from '../copy';

const CSV_COLUMNS = ['title', 'description', 'date', 'time', 'venue', 'neighborhood', 'category', 'ticketUrl', 'price', 'imageUrl'] as const;

function parseCSVLine(line: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] === '"') {
      i += 1;
      let val = '';
      while (i < line.length && line[i] !== '"') {
        val += line[i];
        i += 1;
      }
      if (line[i] === '"') i += 1;
      out.push(val.trim());
      if (line[i] === ',') i += 1;
      continue;
    }
    let val = '';
    while (i < line.length && line[i] !== ',') {
      val += line[i];
      i += 1;
    }
    out.push(val.trim());
    if (line[i] === ',') i += 1;
  }
  return out;
}

function parseCSV(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseCSVLine);
}

function getColumn(row: string[], index: number): string {
  return (row[index] ?? '').trim();
}

const VALID_NEIGHBORHOODS = NEIGHBORHOODS.filter((n) => n !== 'All') as Neighborhood[];

function validateRow(row: string[], rowIndex: number): string | null {
  const title = getColumn(row, 0);
  const date = getColumn(row, 2);
  const venue = getColumn(row, 4);
  const neighborhood = getColumn(row, 5);
  if (!title) return `Row ${rowIndex + 1}: title is required`;
  if (!date) return `Row ${rowIndex + 1}: date is required`;
  if (!venue) return `Row ${rowIndex + 1}: venue is required`;
  if (!neighborhood) return `Row ${rowIndex + 1}: neighborhood is required`;
  if (VALID_NEIGHBORHOODS.indexOf(neighborhood as Neighborhood) === -1) {
    return `Row ${rowIndex + 1}: neighborhood must be one of ${VALID_NEIGHBORHOODS.join(', ')}`;
  }
  return null;
}

function rowToEvent(row: string[]): Omit<Event, 'id'> {
  const neighborhood = (getColumn(row, 5) || 'Capitol Hill') as Neighborhood;
  const coords = NEIGHBORHOOD_DEFAULT_COORDINATES[neighborhood] ?? { lat: 47.6062, lng: -122.3321 };
  const category = getColumn(row, 6) || 'Music';
  const priceStr = getColumn(row, 8);
  const price = priceStr ? parseFloat(priceStr) || 0 : 0;
  return {
    title: getColumn(row, 0),
    description: getColumn(row, 1),
    organizer: '',
    venue: getColumn(row, 4),
    neighborhood,
    coordinates: coords,
    date: getColumn(row, 2),
    time: getColumn(row, 3) || '19:00',
    price: Number.isFinite(price) ? price : 0,
    category: CATEGORIES.filter((c) => c !== 'All').includes(category) ? category : 'Music',
    fomoScore: 0,
    imageUrl: getColumn(row, 9),
    attendees: 0,
    friendAttendees: [],
    tags: [],
    verifiedVenue: false,
    verified: false,
    ticketUrl: getColumn(row, 7) || undefined,
  };
}

interface ImportEventsModalProps {
  onClose: () => void;
  onImported?: () => void;
}

export const ImportEventsModal: React.FC<ImportEventsModalProps> = ({ onClose, onImported }) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<{ rows: string[][]; errors: string[] } | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, success: 0, failed: 0 });
  const [done, setDone] = useState<{ success: number; errors: string[] } | null>(null);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setDone(null);
    setParsed(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = (reader.result as string) || '';
      const rows = parseCSV(text);
      const errors: string[] = [];
      const dataRows: string[][] = [];
      const isHeader = rows.length > 0 && rows[0][0]?.toLowerCase() === 'title';
      const start = isHeader ? 1 : 0;
      for (let i = start; i < rows.length; i++) {
        const err = validateRow(rows[i], i);
        if (err) errors.push(err);
        else dataRows.push(rows[i]);
      }
      setParsed({ rows: dataRows, errors });
    };
    reader.readAsText(f, 'UTF-8');
  }, []);

  const handleStartImport = useCallback(async () => {
    if (!parsed || parsed.rows.length === 0) return;
    setImporting(true);
    setProgress({ current: 0, total: parsed.rows.length, success: 0, failed: 0 });
    const runErrors: string[] = [];
    let success = 0;
    for (let i = 0; i < parsed.rows.length; i++) {
      setProgress((p) => ({ ...p, current: i + 1 }));
      try {
        const payload = rowToEvent(parsed.rows[i]);
        await createEvent(payload);
        success += 1;
        setProgress((p) => ({ ...p, success }));
      } catch (e) {
        runErrors.push(`Row ${i + 1}: ${e instanceof Error ? e.message : 'Failed to create event'}`);
        setProgress((p) => ({ ...p, failed: p.failed + 1 }));
      }
    }
    setImporting(false);
    setDone({ success, errors: runErrors });
    onImported?.();
  }, [parsed, onImported]);

  const validCount = parsed?.rows.length ?? 0;
  const hasErrors = (parsed?.errors.length ?? 0) > 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="import-events-title">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-800">
          <h2 id="import-events-title" className="text-2xl font-black text-white">{COPY.importEventsTitle}</h2>
          <p className="text-slate-400 text-sm mt-2">{COPY.importEventsSubline}</p>
        </div>
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <label className="block">
            <span className="text-slate-400 text-sm font-medium">{COPY.importEventsSelectFile}</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="mt-2 block w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-cyan-500 file:text-slate-900 file:font-bold"
              onChange={handleFileChange}
              disabled={importing}
            />
          </label>
          {file && <p className="text-slate-500 text-sm">{file.name}</p>}
          {parsed && (
            <>
              <p className="text-slate-300 text-sm">
                {validCount} valid rows. {(parsed.errors.length)} validation errors.
              </p>
              {hasErrors && (
                <div className="bg-slate-800/50 rounded-xl p-4 max-h-32 overflow-y-auto">
                  <p className="text-amber-400 font-bold text-sm mb-2">{COPY.importEventsErrors}</p>
                  <ul className="text-xs text-slate-400 space-y-1">
                    {parsed.errors.slice(0, 10).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                    {parsed.errors.length > 10 && <li>… and {parsed.errors.length - 10} more</li>}
                  </ul>
                </div>
              )}
              {importing && (
                <div className="flex items-center gap-3 text-cyan-400">
                  <i className="fas fa-spinner fa-spin" aria-hidden />
                  <span>{COPY.importEventsImporting} {progress.current} / {progress.total}</span>
                </div>
              )}
              {done && (
                <div className="bg-slate-800/50 rounded-xl p-4">
                  <p className="text-cyan-400 font-bold">
                    {COPY.importEventsSuccess} {done.success} {COPY.importEventsSuccessCount}
                  </p>
                  {done.errors.length > 0 && (
                    <ul className="text-xs text-amber-400 mt-2 space-y-1">
                      {done.errors.slice(0, 5).map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                      {done.errors.length > 5 && <li>… and {done.errors.length - 5} more</li>}
                    </ul>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        <div className="p-6 border-t border-slate-800 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 rounded-xl bg-slate-700 text-slate-200 font-bold hover:bg-slate-600 disabled:opacity-50"
            disabled={importing}
          >
            {done ? COPY.importEventsClose : COPY.importEventsCancel}
          </button>
          {parsed && parsed.rows.length > 0 && !done && (
            <button
              type="button"
              onClick={handleStartImport}
              disabled={importing}
              className="px-6 py-3 rounded-xl bg-cyan-500 text-slate-900 font-bold hover:bg-cyan-400 disabled:opacity-50"
            >
              {COPY.importEventsStartImport}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImportEventsModal;
