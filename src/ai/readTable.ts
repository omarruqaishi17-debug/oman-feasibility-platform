// Reads an uploaded file as table rows (CSV, Excel) or as plain text (PDF, Word, text) in the browser.
import { readDocument } from './docExtract';
import { parseCsv } from '../engine/userData';

export async function readRows(file: File): Promise<{ rows?: string[][]; text?: string }> {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  if (file.size > 15 * 1024 * 1024) throw new Error('The file is larger than 15 MB.');
  if (ext === 'csv' || ext === 'tsv') return { rows: parseCsv((await file.text()).replace(/^﻿/, '')) };
  if (ext === 'xlsx' || ext === 'xlsm') {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const rows: string[][] = [];
    wb.eachSheet((ws) => {
      ws.eachRow({ includeEmpty: false }, (row) => {
        const r: string[] = [];
        row.eachCell({ includeEmpty: true }, (c, n) => {
          const v = c.value as unknown;
          const t = v && typeof v === 'object' ? ('result' in (v as object) ? String((v as { result: unknown }).result) : 'text' in (v as object) ? String((v as { text: unknown }).text) : 'richText' in (v as object) ? (v as { richText: { text: string }[] }).richText.map((x) => x.text).join('') : '') : String(v ?? '');
          r[n - 1] = t.trim();
        });
        rows.push(Array.from(r, (x) => x ?? ''));
      });
    });
    return { rows };
  }
  return { text: (await readDocument(file)).text };
}
