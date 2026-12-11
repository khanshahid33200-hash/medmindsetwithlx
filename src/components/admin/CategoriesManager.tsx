'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteCategoryAction, saveCategoryAction } from '@/lib/admin-actions';
import type { EducationalCategory } from '@/types/database';

interface CategoriesManagerProps {
  initialCategories: EducationalCategory[];
}

export function CategoriesManager({ initialCategories }: CategoriesManagerProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<EducationalCategory[]>(initialCategories);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [shortLabel, setShortLabel] = useState('');
  const [description, setDescription] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [displayOrder, setDisplayOrder] = useState<number>(initialCategories.length + 1);
  const [isEnabled, setIsEnabled] = useState(true);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setShortLabel('');
    setDescription('');
    setTargetAudience('');
    setDisplayOrder(categories.length + 1);
    setIsEnabled(true);
  }

  function startEdit(cat: EducationalCategory) {
    setEditingId(cat.id);
    setName(cat.name);
    setShortLabel(cat.short_label || '');
    setDescription(cat.description);
    setTargetAudience(cat.target_audience || '');
    setDisplayOrder(cat.display_order);
    setIsEnabled(cat.is_enabled);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await saveCategoryAction({
      id: editingId || undefined,
      name,
      short_label: shortLabel || null,
      description,
      target_audience: targetAudience || null,
      display_order: displayOrder,
      is_enabled: isEnabled,
    });

    setFeedback({ ok: res.ok, text: res.message });
    setSaving(false);

    if (res.ok) {
      resetForm();
      router.refresh();
    }
  }

  async function toggleEnabled(cat: EducationalCategory) {
    const res = await saveCategoryAction({
      ...cat,
      is_enabled: !cat.is_enabled,
    });
    if (res.ok) {
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, is_enabled: !c.is_enabled } : c))
      );
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    const res = await deleteCategoryAction(id);
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setFeedback({ ok: true, text: res.message });
      router.refresh();
    } else {
      setFeedback({ ok: false, text: res.message });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Educational Categories</h1>
        <p className="mt-1 text-sm text-[#486581]">
          Add, edit, reorder, or disable nursing preparation tracks shown on the public website.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">
            {editingId ? 'Edit Category' : 'Add Category'}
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Category Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., NORCET"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Short Label</label>
            <input
              type="text"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
              placeholder="e.g., AIIMS NORCET"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Target Audience</label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="B.Sc. Nursing & GNM"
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

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#243B53]">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Enabled on public website
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0D7A5F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
          </button>
        </div>

        {feedback ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#486581] uppercase">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Target Audience</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="px-4 py-3 font-semibold text-[#0B1F3A]">{cat.display_order}</td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#0B1F3A]">{cat.name}</p>
                  <p className="line-clamp-1 text-xs text-[#627D98]">{cat.description}</p>
                </td>
                <td className="px-4 py-3 text-xs text-[#486581]">
                  {cat.target_audience || '—'}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleEnabled(cat)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      cat.is_enabled
                        ? 'bg-[#EDF7F4] text-[#095C47]'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {cat.is_enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-[#0B1F3A]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat.id)}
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
