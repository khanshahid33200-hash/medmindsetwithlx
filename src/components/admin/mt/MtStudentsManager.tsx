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

interface BundleOption {
  id: string;
  title: string;
  price_paise: number;
  status: string;
  test_ids?: string[];
}

interface StudentDetailData {
  profile: {
    student_id: string;
    student_code: string | null;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    dob: string | null;
    gender: string | null;
    state: string | null;
    city: string | null;
    created_at: string;
    is_blocked: boolean;
    last_sign_in_at: string | null;
  };
  orders: Array<{
    id: string;
    test_id: string;
    test_title: string;
    amount_paise: number;
    refund_amount_paise: number | null;
    status: string;
    payment_gateway: string | null;
    cf_order_id: string | null;
    cf_payment_id: string | null;
    paid_at: string | null;
    created_at: string;
  }>;
  access: Array<{
    id: string;
    test_id: string;
    test_title: string;
    order_id: string | null;
    granted_at: string;
    revoked_at: string | null;
  }>;
  attempts: Array<{
    id: string;
    test_id: string;
    test_title: string;
    attempt_no: number;
    status: string;
    ranked: boolean;
    score: number | null;
    correct: number | null;
    wrong: number | null;
    unattempted: number | null;
    accuracy: number | null;
    tab_switches: number | null;
    fullscreen_exits: number | null;
    started_at: string;
    submitted_at: string | null;
  }>;
}

export function MtStudentsManager() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [tests, setTests] = useState<TestOption[]>([]);
  const [allTests, setAllTests] = useState<TestOption[]>([]);
  const [bundles, setBundles] = useState<BundleOption[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedTestByStudent, setSelectedTestByStudent] = useState<Record<string, string>>({});
  const [selectedBundleByStudent, setSelectedBundleByStudent] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [studentDetail, setStudentDetail] = useState<StudentDetailData | null>(null);
  const [detailActivateTestId, setDetailActivateTestId] = useState('');
  const [detailBundleId, setDetailBundleId] = useState('');

  const loadStudents = useCallback(async (targetPage: number, searchStr: string) => {
    try {
      const params = new URLSearchParams({ page: String(targetPage) });
      if (searchStr.trim()) params.set('q', searchStr.trim());
      const res = await fetch(`/api/admin/mt/students?${params.toString()}`);
      const json = (await res.json()) as {
        students?: StudentRow[];
        tests?: TestOption[];
        all_tests?: TestOption[];
        bundles?: BundleOption[];
        total?: number;
        pageSize?: number;
        error?: { message: string };
      };
      if (res.ok && json.students) {
        setStudents(json.students);
        setTests(json.tests ?? []);
        setAllTests(json.all_tests ?? json.tests ?? []);
        setBundles(json.bundles ?? []);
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

  async function loadStudentDetail(studentId: string) {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/mt/students/${studentId}`);
      const json = (await res.json()) as StudentDetailData & { error?: { message: string } };
      if (res.ok && json.profile) {
        setStudentDetail(json);
        if (!detailActivateTestId && tests[0]?.id) {
          setDetailActivateTestId(tests[0].id);
        }
      } else {
        setFeedback({ ok: false, text: json.error?.message || 'Failed to load student details.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'Network error loading student details.' });
    } finally {
      setDetailLoading(false);
    }
  }

  async function runAction(
    payload:
      | { action: 'grant_access' | 'revoke_access'; student_id: string; test_id: string }
      | { action: 'activate_bought_test'; student_id: string; test_id: string; order_id?: string }
      | {
          action: 'grant_bundle_free' | 'activate_bought_bundle' | 'revoke_bundle_access';
          student_id: string;
          bundle_id: string;
        }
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
        if (studentDetail?.profile.student_id === payload.student_id) {
          await loadStudentDetail(payload.student_id);
        }
      } else {
        setFeedback({ ok: false, text: json.error?.message || 'Action failed.' });
      }
    } finally {
      setBusyId(null);
    }
  }

  const testTitleMap = new Map(allTests.map((t) => [t.id, t.title]));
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
          placeholder="Search by name, email, phone, city, or LX student ID..."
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
                const chosenBundleId =
                  selectedBundleByStudent[st.student_id] || bundles[0]?.id || '';
                return (
                  <tr key={st.student_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void loadStudentDetail(st.student_id)}
                        className="text-left text-sm font-bold text-[#0B1F3A] hover:text-[#0D7A5F] hover:underline"
                      >
                        {st.full_name}
                      </button>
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
                          {bundles
                            .filter(
                              (b) =>
                                (b.test_ids?.length ?? 0) > 0 &&
                                b.test_ids!.every((tid) => st.unlocked_test_ids.includes(tid))
                            )
                            .map((b) => (
                              <span
                                key={`b-${b.id}`}
                                className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-[#007AFF]"
                              >
                                {b.title} ({b.test_ids?.length ?? 0} tests)
                                <button
                                  type="button"
                                  disabled={busyId === st.student_id}
                                  onClick={() =>
                                    void runAction({
                                      action: 'revoke_bundle_access',
                                      student_id: st.student_id,
                                      bundle_id: b.id,
                                    })
                                  }
                                  title="Revoke entire bundle"
                                  className="ml-1 text-rose-700 hover:text-rose-900"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          {st.unlocked_test_ids
                            .filter((tid) => {
                              const coveredByBundle = bundles.some(
                                (b) =>
                                  (b.test_ids?.length ?? 0) > 0 &&
                                  b.test_ids!.includes(tid) &&
                                  b.test_ids!.every((bt) => st.unlocked_test_ids.includes(bt))
                              );
                              return !coveredByBundle;
                            })
                            .map((tid) => (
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
                      <div className="space-y-1.5">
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
                              className="max-w-[155px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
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
                                  action: 'activate_bought_test',
                                  student_id: st.student_id,
                                  test_id: chosenTestId,
                                })
                              }
                              className="shrink-0 rounded-lg bg-[#0B1F3A] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#17355E] disabled:opacity-50"
                              title="Activate paid test if payment succeeded but test did not unlock"
                            >
                              Paid
                            </button>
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
                              className="shrink-0 rounded-lg bg-[#0D7A5F] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#095C47] disabled:opacity-50"
                            >
                              Free
                            </button>
                          </div>
                        ) : null}
                        {bundles.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={chosenBundleId}
                              onChange={(e) =>
                                setSelectedBundleByStudent((prev) => ({
                                  ...prev,
                                  [st.student_id]: e.target.value,
                                }))
                              }
                              className="max-w-[155px] rounded-lg border border-sky-300 bg-sky-50 px-2 py-1 text-[11px] font-semibold text-[#0B1F3A]"
                            >
                              {bundles.map((b) => (
                                <option key={b.id} value={b.id}>
                                  Bundle: {b.title} (₹{Math.round(b.price_paise / 100)})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={busyId === st.student_id || !chosenBundleId}
                              onClick={() =>
                                void runAction({
                                  action: 'activate_bought_bundle',
                                  student_id: st.student_id,
                                  bundle_id: chosenBundleId,
                                })
                              }
                              className="shrink-0 rounded-lg bg-[#007AFF] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#0066D6] disabled:opacity-50"
                              title="Activate bundle as Paid and unlock all included tests"
                            >
                              Paid Bundle
                            </button>
                            <button
                              type="button"
                              disabled={busyId === st.student_id || !chosenBundleId}
                              onClick={() =>
                                void runAction({
                                  action: 'grant_bundle_free',
                                  student_id: st.student_id,
                                  bundle_id: chosenBundleId,
                                })
                              }
                              className="shrink-0 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              title="Grant bundle access for Free"
                            >
                              Free Bundle
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void loadStudentDetail(st.student_id)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-50"
                        >
                          View Data
                        </button>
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
                      </div>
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

      {detailLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-[#627D98]">
          Loading complete student data...
        </div>
      ) : null}

      {studentDetail ? (
        <div className="space-y-5 rounded-2xl border-2 border-[#0D7A5F]/40 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-bold text-[#0D7A5F] uppercase">Complete Student Record</p>
              <h2 className="mt-0.5 text-xl font-extrabold text-[#0B1F3A]">
                {studentDetail.profile.full_name || 'Student'}
              </h2>
              <p className="text-xs text-[#486581]">
                {studentDetail.profile.email} · {studentDetail.profile.student_code || studentDetail.profile.student_id}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStudentDetail(null)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
            >
              Close ✕
            </button>
          </div>

          <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[#627D98]">Phone</p>
              <p className="mt-0.5 font-semibold text-[#0B1F3A]">{studentDetail.profile.phone || '—'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[#627D98]">City / State</p>
              <p className="mt-0.5 font-semibold text-[#0B1F3A]">
                {[studentDetail.profile.city, studentDetail.profile.state].filter(Boolean).join(', ') || '—'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[#627D98]">Gender / DOB</p>
              <p className="mt-0.5 font-semibold text-[#0B1F3A]">
                {[studentDetail.profile.gender, studentDetail.profile.dob].filter(Boolean).join(' · ') || '—'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[#627D98]">Joined / Last Login</p>
              <p className="mt-0.5 font-semibold text-[#0B1F3A]">
                {new Date(studentDetail.profile.created_at).toLocaleDateString('en-IN')}
                {studentDetail.profile.last_sign_in_at
                  ? ` · ${new Date(studentDetail.profile.last_sign_in_at).toLocaleDateString('en-IN')}`
                  : ''}
              </p>
            </div>
          </div>

          {/* Manual Activate Bought Test */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div>
              <p className="text-xs font-bold text-amber-950">
                Manual Test Activation (If Paid But Not Activated)
              </p>
              <p className="text-[11px] text-amber-900">
                Marks the student&apos;s order as paid and unlocks the selected mock test immediately.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={detailActivateTestId || tests[0]?.id || ''}
                onChange={(e) => setDetailActivateTestId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {tests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busyId === studentDetail.profile.student_id || !(detailActivateTestId || tests[0]?.id)}
                onClick={() =>
                  void runAction({
                    action: 'activate_bought_test',
                    student_id: studentDetail.profile.student_id,
                    test_id: detailActivateTestId || tests[0]?.id || '',
                  })
                }
                className="rounded-lg bg-[#0B1F3A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#17355E] disabled:opacity-50"
              >
                Activate Paid Test
              </button>
            </div>
          </div>

          {bundles.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4">
              <div>
                <p className="text-xs font-bold text-[#0B1F3A]">
                  Grant or Activate Bundle Access (All Included Tests)
                </p>
                <p className="text-[11px] text-[#486581]">
                  Unlock every test in the selected bundle for this student as Paid or Free.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={detailBundleId || bundles[0]?.id || ''}
                  onChange={(e) => setDetailBundleId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  {bundles.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} (₹{Math.round(b.price_paise / 100)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busyId === studentDetail.profile.student_id || !(detailBundleId || bundles[0]?.id)}
                  onClick={() =>
                    void runAction({
                      action: 'activate_bought_bundle',
                      student_id: studentDetail.profile.student_id,
                      bundle_id: detailBundleId || bundles[0]?.id || '',
                    })
                  }
                  className="rounded-lg bg-[#007AFF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0066D6] disabled:opacity-50"
                >
                  Activate Paid Bundle
                </button>
                <button
                  type="button"
                  disabled={busyId === studentDetail.profile.student_id || !(detailBundleId || bundles[0]?.id)}
                  onClick={() =>
                    void runAction({
                      action: 'grant_bundle_free',
                      student_id: studentDetail.profile.student_id,
                      bundle_id: detailBundleId || bundles[0]?.id || '',
                    })
                  }
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Grant Free Bundle
                </button>
              </div>
            </div>
          ) : null}

          {/* Payment Orders */}
          <div>
            <h3 className="text-sm font-bold text-[#0B1F3A]">
              Payment Orders ({studentDetail.orders.length})
            </h3>
            {studentDetail.orders.length === 0 ? (
              <p className="mt-1 text-xs text-[#627D98]">No payment orders found.</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[#627D98] uppercase">
                    <tr>
                      <th className="px-2 py-2">Test</th>
                      <th className="px-2 py-2">Status</th>
                      <th className="px-2 py-2">Gateway / Order ID</th>
                      <th className="px-2 py-2">Date</th>
                      <th className="px-2 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentDetail.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-2 py-2 font-semibold text-[#0B1F3A]">{o.test_title}</td>
                        <td className="px-2 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              o.status === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : o.status === 'pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="px-2 py-2 font-mono text-[11px] text-[#486581]">
                          {o.payment_gateway || 'Cashfree'} · {o.cf_order_id || o.id.slice(0, 8)}
                        </td>
                        <td className="px-2 py-2 text-[#627D98]">
                          {new Date(o.created_at).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <button
                            type="button"
                            disabled={busyId === studentDetail.profile.student_id}
                            onClick={() =>
                              void runAction({
                                action: 'activate_bought_test',
                                student_id: studentDetail.profile.student_id,
                                test_id: o.test_id,
                                order_id: o.id,
                              })
                            }
                            className="rounded-lg bg-[#0D7A5F] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#095C47] disabled:opacity-50"
                          >
                            {o.status === 'paid' ? 'Ensure Unlocked' : 'Mark Paid & Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Access Records */}
          <div>
            <h3 className="text-sm font-bold text-[#0B1F3A]">
              Test Access ({studentDetail.access.length})
            </h3>
            {studentDetail.access.length === 0 ? (
              <p className="mt-1 text-xs text-[#627D98]">No test access records.</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {studentDetail.access.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      a.revoked_at
                        ? 'border-slate-200 bg-slate-50 text-[#627D98]'
                        : 'border-[#BFE3D8] bg-[#EDF7F4] text-[#095C47]'
                    }`}
                  >
                    <p className="font-bold">{a.test_title}</p>
                    <p className="text-[10px]">
                      {a.revoked_at ? 'Revoked' : 'Unlocked'} ·{' '}
                      {new Date(a.granted_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attempts */}
          <div>
            <h3 className="text-sm font-bold text-[#0B1F3A]">
              Exam Attempts ({studentDetail.attempts.length})
            </h3>
            {studentDetail.attempts.length === 0 ? (
              <p className="mt-1 text-xs text-[#627D98]">No exam attempts yet.</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[#627D98] uppercase">
                    <tr>
                      <th className="px-2 py-2">Test</th>
                      <th className="px-2 py-2">#</th>
                      <th className="px-2 py-2">Status</th>
                      <th className="px-2 py-2">Score</th>
                      <th className="px-2 py-2">C / W / U</th>
                      <th className="px-2 py-2">Accuracy</th>
                      <th className="px-2 py-2">Switches</th>
                      <th className="px-2 py-2">Started</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentDetail.attempts.map((a) => (
                      <tr key={a.id}>
                        <td className="px-2 py-2 font-semibold text-[#0B1F3A]">{a.test_title}</td>
                        <td className="px-2 py-2">#{a.attempt_no}</td>
                        <td className="px-2 py-2 uppercase">{a.status}</td>
                        <td className="px-2 py-2 font-bold text-[#0D7A5F]">
                          {a.score !== null ? a.score : '—'}
                        </td>
                        <td className="px-2 py-2">
                          {a.correct ?? 0} / {a.wrong ?? 0} / {a.unattempted ?? 0}
                        </td>
                        <td className="px-2 py-2">{a.accuracy !== null ? `${a.accuracy}%` : '—'}</td>
                        <td className="px-2 py-2">{a.tab_switches ?? 0}</td>
                        <td className="px-2 py-2 text-[#627D98]">
                          {new Date(a.started_at).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
