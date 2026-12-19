'use client';

import { useState } from 'react';

interface PaidStudentRow {
  sr_no: number;
  id: string;
  student_name: string;
  student_email: string;
  test_title: string;
  amount_inr: number;
  paid_at: string;
}

interface AdminPaidStudentsCardProps {
  testId?: string;
  startIso?: string | null;
  endIso?: string | null;
  title?: string;
}

export function AdminPaidStudentsCard({
  testId,
  startIso,
  endIso,
  title = 'Successfully Paid Students',
}: AdminPaidStudentsCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [students, setStudents] = useState<PaidStudentRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  async function fetchPage(targetPage: number) {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(targetPage),
        limit: '10',
      });
      if (testId) qs.set('test_id', testId);
      if (startIso) qs.set('startIso', startIso);
      if (endIso) qs.set('endIso', endIso);

      const res = await fetch(`/api/admin/mt/paid-students?${qs.toString()}`);
      const json = (await res.json()) as {
        students?: PaidStudentRow[];
        page?: number;
        total?: number;
        totalPages?: number;
        error?: { message?: string };
      };
      if (res.ok && json.students) {
        setStudents(json.students);
        setPage(json.page ?? targetPage);
        setTotal(json.total ?? 0);
        setTotalPages(json.totalPages ?? 1);
        setLoaded(true);
      } else {
        setError(json.error?.message || 'Failed to load paid students.');
      }
    } catch {
      setError('Network error while loading paid students.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0B1F3A]">{title}</h2>
          <p className="text-xs text-[#627D98]">
            Shows 10 students per page. Data loads only when you click Load Data.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void fetchPage(loaded ? page : 1)}
          className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
        >
          {loading ? 'Loading...' : loaded ? '↻ Refresh Data' : 'Load Data'}
        </button>
      </div>

      {error ? <p className="mt-3 text-xs font-medium text-rose-700">{error}</p> : null}

      {loaded ? (
        <div className="mt-4">
          {students.length === 0 ? (
            <p className="text-xs text-[#627D98]">No successful payments found for this filter.</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#627D98] uppercase">
                      <th className="px-2 py-2">#</th>
                      <th className="px-2 py-2">Student Name</th>
                      <th className="px-2 py-2">Email</th>
                      {!testId ? <th className="px-2 py-2">Test</th> : null}
                      <th className="px-2 py-2">Paid</th>
                      <th className="px-2 py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-2 py-2 text-[#627D98]">{s.sr_no}</td>
                        <td className="px-2 py-2 font-semibold text-[#0B1F3A]">{s.student_name}</td>
                        <td className="px-2 py-2 text-[#486581]">{s.student_email || '—'}</td>
                        {!testId ? <td className="px-2 py-2 text-[#243B53]">{s.test_title}</td> : null}
                        <td className="px-2 py-2 font-bold text-[#095C47]">₹{s.amount_inr}</td>
                        <td className="px-2 py-2 text-[#627D98]">
                          {new Date(s.paid_at).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                <p className="text-[#627D98]">
                  Showing page <span className="font-semibold text-[#0B1F3A]">{page}</span> of{' '}
                  <span className="font-semibold text-[#0B1F3A]">{totalPages}</span> ({total}{' '}
                  students)
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={loading || page <= 1}
                    onClick={() => void fetchPage(page - 1)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-50"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    disabled={loading || page >= totalPages}
                    onClick={() => void fetchPage(page + 1)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-50"
                  >
                    Next →
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
