'use client';

import { useMemo, useState } from 'react';
import { formatPublishedDate } from '@/components/VideoCard';
import {
  deleteContactMessageAction,
  updateContactStatusAction,
} from '@/lib/admin-actions';
import {
  CONTACT_CATEGORIES,
  type ContactMessage,
  type ContactStatus,
} from '@/types/database';

interface ContactManagerProps {
  initialMessages: ContactMessage[];
}

const PAGE_SIZE = 10;

export function ContactManager({ initialMessages }: ContactManagerProps) {
  const [messages, setMessages] = useState<ContactMessage[]>(initialMessages);
  const [statusFilter, setStatusFilter] = useState<'all' | ContactStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || m.category === categoryFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q);
      return matchesStatus && matchesCategory && matchesQuery;
    });
  }, [messages, statusFilter, categoryFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  async function setStatus(id: string, status: ContactStatus) {
    setBusyId(id);
    const res = await updateContactStatusAction(id, status);
    if (res.ok) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      if (selected?.id === id) setSelected({ ...selected, status });
    }
    setBusyId(null);
  }

  async function removeMessage(id: string) {
    setBusyId(id);
    const res = await deleteContactMessageAction(id);
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selected?.id === id) setSelected(null);
    }
    setBusyId(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Contact Form Submissions</h1>
        <p className="mt-1 text-sm text-[#486581]">
          Search, filter by category, mark as read, archive, or delete student doubts &amp; inquiries.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', 'unread', 'read', 'archived'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold uppercase ${
                statusFilter === tab
                  ? 'bg-[#0B1F3A] text-white'
                  : 'border border-slate-300 bg-white text-[#243B53]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0B1F3A]"
          >
            <option value="all">All Categories</option>
            {CONTACT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, subject..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0B1F3A]"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#486581] uppercase">
              <tr>
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Category &amp; Subject</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length > 0 ? (
                paged.map((msg) => (
                  <tr
                    key={msg.id}
                    onClick={() => setSelected(msg)}
                    className={`cursor-pointer hover:bg-slate-50 ${
                      selected?.id === msg.id ? 'bg-[#EDF7F4]/60' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B1F3A]">{msg.name}</p>
                      <p className="text-xs text-[#627D98]">{msg.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#243B53]">
                        {msg.category}
                      </span>
                      <p className="mt-1 text-xs font-medium text-[#243B53]">{msg.subject}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          msg.status === 'unread'
                            ? 'bg-[#EDF7F4] text-[#095C47]'
                            : 'bg-slate-100 text-[#486581]'
                        }`}
                      >
                        {msg.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-[#486581]">
                      {formatPublishedDate(msg.created_at)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-[#486581]">
                    No messages match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-[#486581]">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded border border-slate-300 px-2.5 py-1 font-semibold disabled:opacity-50"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded border border-slate-300 px-2.5 py-1 font-semibold disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-block rounded bg-[#EDF7F4] px-2 py-0.5 text-[11px] font-semibold text-[#095C47]">
                    {selected.category}
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-[#0B1F3A]">{selected.subject}</h2>
                  <p className="mt-1 text-xs text-[#486581]">
                    From {selected.name} ({selected.email})
                    {selected.phone ? ` • ${selected.phone}` : ''}
                  </p>
                </div>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#486581]">
                  {selected.status}
                </span>
              </div>

              <p className="whitespace-pre-line text-sm leading-relaxed text-[#243B53]">
                {selected.message}
              </p>

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                {selected.status !== 'read' ? (
                  <button
                    type="button"
                    disabled={busyId === selected.id}
                    onClick={() => setStatus(selected.id, 'read')}
                    className="rounded-md bg-[#0D7A5F] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Mark as Read
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === selected.id}
                    onClick={() => setStatus(selected.id, 'unread')}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A]"
                  >
                    Mark Unread
                  </button>
                )}

                {selected.status !== 'archived' ? (
                  <button
                    type="button"
                    disabled={busyId === selected.id}
                    onClick={() => setStatus(selected.id, 'archived')}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A]"
                  >
                    Archive
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={busyId === selected.id}
                  onClick={() => removeMessage(selected.id)}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#486581]">
              Select a message from the table to view its full details and actions.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
