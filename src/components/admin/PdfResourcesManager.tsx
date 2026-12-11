'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatPublishedDate } from '@/components/VideoCard';
import { deletePdfResourceAction, savePdfResourceAction } from '@/lib/admin-actions';
import { PDF_CATEGORIES, type PdfResource } from '@/types/database';

interface PdfResourcesManagerProps {
  initialResources: PdfResource[];
}

const PAGE_SIZE = 10;

export function PdfResourcesManager({ initialResources }: PdfResourcesManagerProps) {
  const router = useRouter();
  const [resources, setResources] = useState<PdfResource[]>(initialResources);
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(PDF_CATEGORIES[0]);
  const [driveUrl, setDriveUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState<number>(initialResources.length + 1);
  const [isPublished, setIsPublished] = useState(true);

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const totalPages = Math.max(1, Math.ceil(resources.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = resources.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory(PDF_CATEGORIES[0]);
    setDriveUrl('');
    setCoverImageUrl('');
    setDisplayOrder(resources.length + 1);
    setIsPublished(true);
  }

  function startEdit(item: PdfResource) {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setDriveUrl(item.drive_url);
    setCoverImageUrl(item.cover_image_url || '');
    setDisplayOrder(item.display_order);
    setIsPublished(item.is_published);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleCoverUpload(file: File | undefined) {
    if (!file) return;
    setUploadingCover(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('kind', 'pdf-cover');

      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const json = (await res.json()) as { ok: boolean; url?: string; error?: string };

      if (!res.ok || !json.ok || !json.url) {
        setFeedback({ ok: false, text: json.error || 'Cover image upload failed.' });
      } else {
        setCoverImageUrl(json.url);
        setFeedback({ ok: true, text: 'Cover image uploaded. Click Save PDF Resource.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'Network error uploading cover image.' });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await savePdfResourceAction({
      id: editingId || undefined,
      title,
      description,
      category,
      drive_url: driveUrl,
      cover_image_url: coverImageUrl.trim() || null,
      display_order: displayOrder,
      is_published: isPublished,
    });

    setFeedback({ ok: res.ok, text: res.message });
    setSaving(false);

    if (res.ok) {
      resetForm();
      router.refresh();
    }
  }

  async function togglePublish(item: PdfResource) {
    const res = await savePdfResourceAction({
      id: item.id,
      title: item.title,
      description: item.description,
      category: item.category,
      drive_url: item.drive_url,
      cover_image_url: item.cover_image_url,
      display_order: item.display_order,
      is_published: !item.is_published,
    });

    if (res.ok) {
      setResources((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, is_published: !r.is_published } : r))
      );
      router.refresh();
    } else {
      setFeedback({ ok: false, text: res.message });
    }
  }

  async function handleDelete(id: string) {
    const res = await deletePdfResourceAction(id);
    if (res.ok) {
      setResources((prev) => prev.filter((r) => r.id !== id));
      setFeedback({ ok: true, text: res.message });
      router.refresh();
    } else {
      setFeedback({ ok: false, text: res.message });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A]">PDF Resource Management</h1>
        <p className="mt-1 text-sm text-[#486581]">
          Add public Google Drive sharing links for study materials (no PDF files are stored on the
          website).
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">
            {editingId ? 'Edit PDF Resource' : 'Add New PDF Resource'}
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
            <label className="block text-xs font-semibold text-[#243B53]">PDF Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Pharmacology High-Yield Notes"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {PDF_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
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
          <label className="block text-xs font-semibold text-[#243B53]">
            Google Drive Sharing URL * (must start with https://drive.google.com or https://docs.google.com)
          </label>
          <input
            type="url"
            required
            value={driveUrl}
            onChange={(e) => setDriveUrl(e.target.value)}
            placeholder="https://drive.google.com/file/d/..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">Short Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of what this study PDF covers..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">
            Optional Cover Image URL or Upload
          </label>
          <input
            type="text"
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            placeholder="https://... (optional)"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleCoverUpload(e.target.files?.[0])}
            className="mt-2 block w-full text-xs text-[#486581]"
          />
          {uploadingCover ? (
            <p className="mt-1 text-xs text-[#0D7A5F]">Uploading cover image...</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#243B53]">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Publish immediately on /pdfs
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0D7A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update PDF Resource' : 'Save PDF Resource'}
          </button>
        </div>

        {feedback ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#486581] uppercase">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Resource</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paged.length > 0 ? (
              paged.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-semibold text-[#0B1F3A]">{item.display_order}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {item.cover_image_url ? (
                        <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded bg-slate-100">
                          <Image
                            src={item.cover_image_url}
                            alt={item.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                      ) : null}
                      <div>
                        <a
                          href={item.drive_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#0B1F3A] hover:text-[#0D7A5F]"
                        >
                          {item.title} ↗
                        </a>
                        <p className="text-xs text-[#627D98]">
                          Added {formatPublishedDate(item.created_at)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#243B53]">{item.category}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => togglePublish(item)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        item.is_published
                          ? 'bg-[#EDF7F4] text-[#095C47]'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.is_published ? 'Published' : 'Unpublished'}
                    </button>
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
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#486581]">
                  No Google Drive PDF resources added yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-[#486581]">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
