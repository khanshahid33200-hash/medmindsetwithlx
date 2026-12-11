'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteTestSeriesAction, saveTestSeriesAction } from '@/lib/admin-actions';
import type { TestSeriesItem, TestSeriesStatus } from '@/types/database';

interface TestSeriesManagerProps {
  initialSeries: TestSeriesItem[];
}

export function TestSeriesManager({ initialSeries }: TestSeriesManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState<TestSeriesItem[]>(initialSeries);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('AIIMS NORCET');
  const [description, setDescription] = useState('');
  const [testsCountLabel, setTestsCountLabel] = useState('');
  const [accessInfo, setAccessInfo] = useState('Coming Soon');
  const [externalUrl, setExternalUrl] = useState('');
  const [status, setStatus] = useState<TestSeriesStatus>('coming_soon');
  const [isVisible, setIsVisible] = useState(true);
  const [displayOrder, setDisplayOrder] = useState<number>(initialSeries.length + 1);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setCategory('AIIMS NORCET');
    setDescription('');
    setTestsCountLabel('');
    setAccessInfo('Coming Soon');
    setExternalUrl('');
    setStatus('coming_soon');
    setIsVisible(true);
    setDisplayOrder(items.length + 1);
  }

  function startEdit(item: TestSeriesItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setDescription(item.description);
    setTestsCountLabel(item.tests_count_label || '');
    setAccessInfo(item.access_info);
    setExternalUrl(item.external_url || '');
    setStatus(item.status);
    setIsVisible(item.is_visible);
    setDisplayOrder(item.display_order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await saveTestSeriesAction({
      id: editingId || undefined,
      title,
      category,
      description,
      tests_count_label: testsCountLabel.trim() || null,
      access_info: accessInfo,
      external_url: externalUrl.trim() || null,
      status,
      is_visible: isVisible,
      display_order: displayOrder,
    });

    setFeedback({ ok: res.ok, text: res.message });
    setSaving(false);

    if (res.ok) {
      resetForm();
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    const res = await deleteTestSeriesAction(id);
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      setFeedback({ ok: true, text: res.message });
      router.refresh();
    } else {
      setFeedback({ ok: false, text: res.message });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Test Series Card Management</h1>
        <p className="mt-1 text-sm text-[#486581]">
          Add, edit, reorder, or hide informational test series cards shown on the Homepage and /mock-tests.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">
            {editingId ? 'Edit Test Series Card' : 'Create Test Series Card'}
          </h2>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#486581] hover:text-[#0B1F3A]"
            >
              Cancel Edit
            </button>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., AIIMS NORCET Test Series"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Exam Category *</label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="AIIMS NORCET, SGPGI, RRB..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Display Order</label>
            <input
              type="number"
              min={0}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Tests Count Label (Optional)
            </label>
            <input
              type="text"
              value={testsCountLabel}
              onChange={(e) => setTestsCountLabel(e.target.value)}
              placeholder="e.g., 15 Full Mock Tests"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Access Label</label>
            <input
              type="text"
              value={accessInfo}
              onChange={(e) => setAccessInfo(e.target.value)}
              placeholder="Coming Soon"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TestSeriesStatus)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="coming_soon">Coming Soon</option>
              <option value="active">Active (External Link)</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              External Test URL (Optional)
            </label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#243B53]">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Visible on public website
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0D7A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47]"
          >
            {saving ? 'Saving...' : editingId ? 'Update Test Series' : 'Save Test Series'}
          </button>
        </div>

        {feedback ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#486581] uppercase">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Test Series</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-semibold text-[#0B1F3A]">{item.display_order}</td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#0B1F3A]">{item.title}</p>
                  <p className="line-clamp-1 text-xs text-[#627D98]">{item.description}</p>
                </td>
                <td className="px-4 py-3 text-xs text-[#243B53]">{item.category}</td>
                <td className="px-4 py-3">
                  <span className="rounded bg-[#EDF7F4] px-2.5 py-0.5 text-xs font-semibold text-[#095C47] uppercase">
                    {item.is_visible ? item.status.replace('_', ' ') : 'Hidden'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-[#0B1F3A]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
