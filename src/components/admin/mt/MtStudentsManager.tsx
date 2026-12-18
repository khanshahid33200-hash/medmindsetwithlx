'use client';

import { useCallback, useEffect, useState } from 'react';

interface StudentRow {
  student_id: string;
  student_code: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  created_at: string;
  is_blocked: boolean;
  unlocked_test_ids: string[];
}

interface TestOption {
  id: string;
  title: string;
  price_paise: number;
  status: string;
}

export function MtStudentsManager() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [tests, setTests] = useState<TestOption[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedTestByStudent, setSelectedTestByStudent] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const loadStudents = useCallback(async (targetPage: number, searchStr: string) => {
    try {
      const params = new URLSearchParams({ page: String(targetPage) });
      if (searchStr.trim()) params.set('q', searchStr.trim());
      const res = await fetch(`/api/admin/mt/students?${params.toString()}`);
      const json = (await res.json()) as {
        students?: StudentRow[];
        tests?: TestOption[];
        total?: number;
        pageSize?: number;
        error?: { message: string };
      };
      if (res.ok && json.students) {
        setStudents(json.students);
        setTests(json.tests ?? []);
        setTotal(json.total ?? json.students.length);
        setPageSize(json.pageSize ?? 25);
      } else if (json.error) {
        setFeedback({ ok: false, text: json.error.message });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStudents(1, '');
  }, [loadStudents]);

  async function runAction(
    payload:
      | { action: 'grant_access' | 'revoke_access'; student_id: string; test_id: string }
      | { action: 'block' | 'unblock'; student_id: string }
  ) {
    setBusyId(payload.student_id);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/mt/students', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: { message: string } };
      if (res.ok) {
        setFeedback({ ok: true, text: json.message || 'Updated.' });
        await loadStudents(page, query);
      } else {
        setFeedback({ ok: false, text: json.error?.message || 'Action failed.' });
      }
    } finally {
      setBusyId(null);
    }
  }

  const testTitleMap = new Map(tests.map((t) => [t.id, t.title]));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">Registered Students ({total})</h1>
          <p className="mt-1 text-sm text-[#486581]">
            View registered students, grant free test access, or block/unblock student accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void loadStudents(page, query);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
        >
          ↻ Refresh
        </button>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setLoading(true);
          void loadStudents(1, query);
        }}
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-4"
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, city, or LX student ID..."
          className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0D7A5F] focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#17355E]"
        >
          Search
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {loading ? (
          <p className="p-6 text-sm text-[#627D98]">Loading registered students...</p>
        ) : students.length === 0 ? (
          <p className="p-6 text-sm text-[#627D98]">No registered students found.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-[#627D98] uppercase">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">City / Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Unlocked Tests</th>
                <th className="px-4 py-3">Grant Free Access</th>
                <th className="px-4 py-3 text-right">Account Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((st) => {
                const chosenTestId =
                  selectedTestByStudent[st.student_id] || tests[0]?.id || '';
                return (
                  <tr key={st.student_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="text-sm font-bold text-[#0B1F3A]">{st.full_name}</p>
                      <p className="text-[#486581]">{st.email}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#627D98]">
                        {st.student_code} · Joined{' '}
                        {new Date(st.created_at).toLocaleDateString('en-IN')}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#243B53]">
                      <p>{st.city || '—'}</p>
                      <p className="text-[11px] text-[#627D98]">{st.phone || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      {st.is_blocked ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800 uppercase">
                          Blocked
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 uppercase">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {st.unlocked_test_ids.length === 0 ? (
                        <span className="text-[#627D98]">None</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {st.unlocked_test_ids.map((tid) => (
                            <span
                              key={tid}
                              className="inline-flex items-center gap-1 rounded-full bg-[#EDF7F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#095C47]"
                            >
                              {testTitleMap.get(tid) || 'Test'}
                              <button
                                type="button"
                                disabled={busyId === st.student_id}
                                onClick={() =>
                                  void runAction({
                                    action: 'revoke_access',
                                    student_id: st.student_id,
                                    test_id: tid,
                                  })
                                }
                                title="Revoke access"
                                className="ml-1 text-rose-700 hover:text-rose-900"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {tests.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <select
                            value={chosenTestId}
                            onChange={(e) =>
                              setSelectedTestByStudent((prev) => ({
                                ...prev,
                                [st.student_id]: e.target.value,
                              }))
                            }
                            className="max-w-[170px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                          >
                            {tests.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.title}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={busyId === st.student_id || !chosenTestId}
                            onClick={() =>
                              void runAction({
                                action: 'grant_access',
                                student_id: st.student_id,
                                test_id: chosenTestId,
                              })
                            }
                            className="shrink-0 rounded-lg bg-[#0D7A5F] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#095C47] disabled:opacity-50"
                          >
                            Grant Free
                          </button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === st.student_id}
                        onClick={() =>
                          void runAction({
                            action: st.is_blocked ? 'unblock' : 'block',
                            student_id: st.student_id,
                          })
                        }
                        className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50 ${
                          st.is_blocked
                            ? 'bg-[#0D7A5F] hover:bg-[#095C47]'
                            : 'bg-rose-600 hover:bg-rose-700'
                        }`}
                      >
                        {st.is_blocked ? 'Unblock' : 'Block Student'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-[#486581]">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                const next = page - 1;
                setPage(next);
                void loadStudents(next, query);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              ← Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                const next = page + 1;
                setPage(next);
                void loadStudents(next, query);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Next →
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
