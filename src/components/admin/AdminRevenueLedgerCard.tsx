'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface LedgerEntry {
  id: string;
  cf_order_id: string | null;
  student_name: string;
  student_email: string;
  product_name: string;
  amount_paise: number;
  refund_amount_paise: number;
  status: string;
  gateway: string;
  created_at: string;
}

interface AdminRevenueLedgerCardProps {
  totalRevenuePaise: number;
  totalRefundPaise: number;
  startIso: string | null;
  endIso: string | null;
}

export function AdminRevenueLedgerCard({
  totalRevenuePaise,
  totalRefundPaise,
  startIso,
  endIso,
}: AdminRevenueLedgerCardProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[] | null>(null);
  const [summary, setSummary] = useState<{
    gross_success_paise: number;
    total_refund_paise: number;
    net_revenue_paise: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function fetchLedgerData() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (startIso) params.set('startIso', startIso);
      if (endIso) params.set('endIso', endIso);
      const res = await fetch(`/api/admin/mt/ledger?${params.toString()}`);
      const json = (await res.json()) as {
        entries?: LedgerEntry[];
        summary?: {
          gross_success_paise: number;
          total_refund_paise: number;
          net_revenue_paise: number;
        };
        error?: { message: string };
      };
      if (res.ok && json.entries) {
        setEntries(json.entries);
        setSummary(json.summary ?? null);
      } else {
        setError(json.error?.message || 'Could not load transaction ledger.');
      }
    } catch {
      setError('Network error loading transaction ledger.');
    } finally {
      setLoading(false);
    }
  }

  async function toggleLedger() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    await fetchLedgerData();
  }

  async function handleSyncRefunds() {
    setSyncing(true);
    setSyncNote(null);
    setError(null);
    try {
      const res = await fetch('/api/admin/mt/sync-refunds', { method: 'POST' });
      const json = (await res.json()) as {
        ok?: boolean;
        checked?: number;
        updated?: number;
        error?: { message: string };
      };
      if (res.ok) {
        setSyncNote(`Checked ${json.checked ?? 0} orders, synced ${json.updated ?? 0} refund(s).`);
        await fetchLedgerData();
        router.refresh();
      } else {
        setError(json.error?.message || 'Could not sync refunds from Cashfree.');
      }
    } catch {
      setError('Network error syncing refunds from Cashfree.');
    } finally {
      setSyncing(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void toggleLedger()}
        className="w-full rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-5 text-left transition hover:border-[#0D7A5F] hover:shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#095C47] uppercase">Total Revenue</p>
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#095C47]">
            {open ? 'Hide Ledger ▲' : 'View Ledger ▼'}
          </span>
        </div>
        <p className="mt-2 text-3xl font-extrabold text-[#0B1F3A]">
          ₹{(totalRevenuePaise / 100).toFixed(0)}
        </p>
        <p className="mt-1 text-xs text-[#095C47]">
          Success − Refund (₹{(totalRefundPaise / 100).toFixed(0)}) · Click for all transactions
        </p>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A]">
                  Payment &amp; Refund Transaction Ledger
                </h2>
                {summary ? (
                  <p className="mt-0.5 text-xs font-semibold text-[#486581]">
                    Total Success: ₹{(summary.gross_success_paise / 100).toFixed(0)} − Total
                    Refund: ₹{(summary.total_refund_paise / 100).toFixed(0)} ={' '}
                    <span className="text-[#0D7A5F]">
                      Total Revenue: ₹{(summary.net_revenue_paise / 100).toFixed(0)}
                    </span>
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleSyncRefunds()}
                  className="rounded-lg bg-[#0D7A5F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
                >
                  {syncing ? 'Syncing...' : '↻ Sync Cashfree Refunds'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                >
                  Close ✕
                </button>
              </div>
            </div>
            {syncNote ? (
              <div className="border-b border-emerald-200 bg-emerald-50 px-6 py-2 text-xs font-semibold text-emerald-900">
                {syncNote}
              </div>
            ) : null}

            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <p className="text-sm text-[#627D98]">Loading transactions...</p>
              ) : error ? (
                <p className="text-sm font-semibold text-rose-700">{error}</p>
              ) : !entries || entries.length === 0 ? (
                <p className="text-sm text-[#627D98]">
                  No transactions found in this date range.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold text-[#627D98] uppercase">
                      <tr>
                        <th className="px-3 py-2.5">Date &amp; Time</th>
                        <th className="px-3 py-2.5">Order ID</th>
                        <th className="px-3 py-2.5">Student</th>
                        <th className="px-3 py-2.5">Product</th>
                        <th className="px-3 py-2.5">Amount</th>
                        <th className="px-3 py-2.5">Refund</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {entries.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5 text-[#486581]">
                            {new Date(tx.created_at).toLocaleString('en-IN')}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-[#0B1F3A]">
                            {tx.id}
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-[#0B1F3A]">{tx.student_name}</p>
                            <p className="text-[11px] text-[#627D98]">{tx.student_email}</p>
                          </td>
                          <td className="px-3 py-2.5 text-[#243B53]">{tx.product_name}</td>
                          <td className="px-3 py-2.5 font-bold text-[#0B1F3A]">
                            ₹{(tx.amount_paise / 100).toFixed(0)}
                          </td>
                          <td className="px-3 py-2.5 font-bold text-rose-700">
                            {tx.refund_amount_paise > 0
                              ? `₹${(tx.refund_amount_paise / 100).toFixed(0)}`
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                tx.status === 'paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : tx.status === 'refunded' || tx.status === 'partially_refunded'
                                    ? 'bg-sky-100 text-sky-800'
                                    : tx.status === 'failed'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
