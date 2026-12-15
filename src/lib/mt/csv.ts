import { z } from 'zod';

export const MT_CSV_HEADERS = [
  'question_text',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'correct_option',
  'explanation',
  'subject',
  'image_url',
] as const;

export const MAX_CSV_BYTES = 1 * 1024 * 1024; // 1 MB
export const MAX_CSV_ROWS = 500;

export interface ParsedCsvQuestionRow {
  rowNumber: number;
  body: string;
  options: [
    { id: 'a'; text: string },
    { id: 'b'; text: string },
    { id: 'c'; text: string },
    { id: 'd'; text: string },
  ];
  correct_option: 'a' | 'b' | 'c' | 'd';
  explanation: string;
  subject: string;
  image_url: string;
}

export interface CsvRowError {
  rowNumber: number;
  column: string;
  reason: string;
}

export interface CsvDryRunResult {
  totalRows: number;
  validCount: number;
  errors: CsvRowError[];
  warnings: string[];
  validRows: ParsedCsvQuestionRow[];
}

function getAllowedImageHosts(): string[] {
  const hosts: string[] = [];
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) {
    try {
      hosts.push(new URL(supabaseUrl).hostname.toLowerCase());
    } catch {}
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl) {
    try {
      hosts.push(new URL(siteUrl).hostname.toLowerCase());
    } catch {}
  }
  return hosts;
}

function isValidImageUrl(val: string): boolean {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== 'https:') return false;
    const allowed = getAllowedImageHosts();
    if (allowed.length === 0) return true;
    const host = parsed.hostname.toLowerCase();
    return allowed.some((h) => host === h || host.endsWith('.supabase.co'));
  } catch {
    return false;
  }
}

const csvRowSchema = z.object({
  question_text: z.string().trim().min(1, 'Required (1–2000 chars)').max(2000, 'Max 2000 chars'),
  option_a: z.string().trim().min(1, 'Required (1–500 chars)').max(500, 'Max 500 chars'),
  option_b: z.string().trim().min(1, 'Required (1–500 chars)').max(500, 'Max 500 chars'),
  option_c: z.string().trim().min(1, 'Required (1–500 chars)').max(500, 'Max 500 chars'),
  option_d: z.string().trim().min(1, 'Required (1–500 chars)').max(500, 'Max 500 chars'),
  correct_option: z
    .string()
    .trim()
    .transform((v) => v.toLowerCase())
    .refine((v): v is 'a' | 'b' | 'c' | 'd' => ['a', 'b', 'c', 'd'].includes(v), {
      message: 'Must be a, b, c, or d',
    }),
  explanation: z.string().trim().max(5000, 'Max 5000 chars').optional().default(''),
  subject: z.string().trim().max(80, 'Max 80 chars').optional().default(''),
  image_url: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(isValidImageUrl, 'Must be empty or https URL on allowed storage host'),
});

/**
 * RFC-4180 CSV parser supporting quoted fields, escaped quotes (""), and LF/CRLF.
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const clean = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

export function validateAndParseQuestionsCsv(csvText: string): CsvDryRunResult {
  if (Buffer.byteLength(csvText, 'utf8') > MAX_CSV_BYTES) {
    return {
      totalRows: 0,
      validCount: 0,
      errors: [{ rowNumber: 0, column: 'file', reason: 'CSV file exceeds 1 MB limit.' }],
      warnings: [],
      validRows: [],
    };
  }

  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return {
      totalRows: 0,
      validCount: 0,
      errors: [
        {
          rowNumber: 1,
          column: 'header',
          reason: 'CSV must include header row and at least 1 question row.',
        },
      ],
      warnings: [],
      validRows: [],
    };
  }

  const header = matrix[0].map((h) => h.trim().toLowerCase());
  const missingHeaders = MT_CSV_HEADERS.filter((req) => !header.includes(req));
  if (missingHeaders.length > 0) {
    return {
      totalRows: 0,
      validCount: 0,
      errors: [
        {
          rowNumber: 1,
          column: 'header',
          reason: `Missing required columns: ${missingHeaders.join(', ')}`,
        },
      ],
      warnings: [],
      validRows: [],
    };
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length > MAX_CSV_ROWS) {
    return {
      totalRows: dataRows.length,
      validCount: 0,
      errors: [
        {
          rowNumber: 0,
          column: 'file',
          reason: `Too many rows (${dataRows.length}). Maximum allowed is ${MAX_CSV_ROWS} rows.`,
        },
      ],
      warnings: [],
      validRows: [],
    };
  }

  const idxMap = new Map<string, number>();
  header.forEach((h, i) => idxMap.set(h, i));

  const errors: CsvRowError[] = [];
  const warnings: string[] = [];
  const validRows: ParsedCsvQuestionRow[] = [];
  const seenQuestions = new Map<string, number>();

  dataRows.forEach((rawCols, i) => {
    const rowNumber = i + 2; // 1-indexed including header
    const get = (col: string) => (rawCols[idxMap.get(col) ?? -1] ?? '').trim();

    const candidate = {
      question_text: get('question_text'),
      option_a: get('option_a'),
      option_b: get('option_b'),
      option_c: get('option_c'),
      option_d: get('option_d'),
      correct_option: get('correct_option'),
      explanation: get('explanation'),
      subject: get('subject'),
      image_url: get('image_url'),
    };

    const parsed = csvRowSchema.safeParse(candidate);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push({
          rowNumber,
          column: String(issue.path[0] || 'row'),
          reason: issue.message,
        });
      }
      return;
    }

    const qNorm = parsed.data.question_text.toLowerCase();
    const prevRow = seenQuestions.get(qNorm);
    if (prevRow) {
      warnings.push(`Row ${rowNumber} duplicates question text from row ${prevRow}.`);
    } else {
      seenQuestions.set(qNorm, rowNumber);
    }

    validRows.push({
      rowNumber,
      body: parsed.data.question_text,
      options: [
        { id: 'a', text: parsed.data.option_a },
        { id: 'b', text: parsed.data.option_b },
        { id: 'c', text: parsed.data.option_c },
        { id: 'd', text: parsed.data.option_d },
      ],
      correct_option: parsed.data.correct_option,
      explanation: parsed.data.explanation,
      subject: parsed.data.subject,
      image_url: parsed.data.image_url,
    });
  });

  return {
    totalRows: dataRows.length,
    validCount: validRows.length,
    errors,
    warnings,
    validRows,
  };
}

/**
 * Prevent spreadsheet formula injection (=, +, -, @) on CSV export (Section 12).
 */
export function csvSafeCell(value: unknown): string {
  const raw = String(value ?? '');
  const guarded = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}
