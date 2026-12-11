'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { formatPublishedDate } from '@/components/VideoCard';
import { deleteAnnouncementAction, saveAnnouncementAction } from '@/lib/admin-actions';
import {
  UPDATE_CATEGORIES,
  type Announcement,
  type AnnouncementStatus,
} from '@/types/database';

interface AnnouncementsManagerProps {
  initialAnnouncements: Announcement[];
}

const PAGE_SIZE = 8;

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function AnnouncementsManager({ initialAnnouncements }: AnnouncementsManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState<Announcement[]>(initialAnnouncements);
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [categoryTag, setCategoryTag] = useState<string>(UPDATE_CATEGORIES[0]);
  const [externalUrl, setExternalUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState<AnnouncementStatus>('published');
  const [isPinned, setIsPinned] = useState(false);
  const [scheduledFor, setScheduledFor] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSummary('');
    setBody('');
    setCategoryTag(UPDATE_CATEGORIES[0]);
    setExternalUrl('');
    setImageUrl('');
    setStatus('published');
    setIsPinned(false);
    setScheduledFor('');
    setExpiresAt('');
  }

  function startEdit(item: Announcement) {
    setEditingId(item.id);
    setTitle(item.title);
    setSummary(item.summary);
    setBody(item.body);
    setCategoryTag(item.category_tag);
    setExternalUrl(item.external_url || '');
    setImageUrl(item.image_url || '');
    setStatus(item.status);
    setIsPinned(item.is_pinned);
    setScheduledFor(toDateTimeLocal(item.scheduled_for));
    setExpiresAt(toDateTimeLocal(item.expires_at));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setUploadingImg(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('kind', 'update-image');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const json = (await res.json()) as { ok: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) {
        setFeedback({ ok: false, text: json.error || 'Image upload failed.' });
      } else {
        setImageUrl(json.url);
        setFeedback({ ok: true, text: 'Update image uploaded. Click Save Update.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'Network error uploading image.' });
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await saveAnnouncementAction({
      id: editingId || undefined,
      title,
      summary,
      body,
      category_tag: categoryTag,
      external_url: externalUrl.trim() || null,
      image_url: imageUrl.trim() || null,
      status,
      is_pinned: isPinned,
      scheduled_for: scheduledFor ? new Date(scheduledFor).toISOString() : null,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
    });

    setFeedback({ ok: res.ok, text: res.message });
    setSaving(false);

    if (res.ok) {
      resetForm();
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    const res = await deleteAnnouncementAction(id);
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
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Updates &amp; Announcements</h1>
        <p className="mt-1 text-sm text-[#486581]">
          Publish, schedule, pin/feature, attach an optional image, or set expiry dates for
          nursing notifications.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">
            {editingId ? 'Edit Update' : 'Create New Update'}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Category</label>
            <select
              value={categoryTag}
              onChange={(e) => setCategoryTag(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {UPDATE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">Short Description</label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Brief one-line overview shown on preview cards"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">Full Content *</label>
          <textarea
            rows={4}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AnnouncementStatus)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Schedule For (Optional)
            </label>
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Expires At (Optional)
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              External URL (Optional)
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

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">
            Optional Image URL or Upload
          </label>
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://... (optional)"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleImageUpload(e.target.files?.[0])}
            className="mt-2 block w-full text-xs text-[#486581]"
          />
          {uploadingImg ? (
            <p className="mt-1 text-xs text-[#0D7A5F]">Uploading image...</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#243B53]">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#0D7A5F]"
            />
            Feature / Pin this update
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0D7A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Update Notice' : 'Save Update'}
          </button>
        </div>

        {feedback ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#486581] uppercase">
            <tr>
              <th className="px-4 py-3">Update</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paged.length > 0 ? (
              paged.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0B1F3A]">
                      {item.is_pinned ? '★ ' : ''}
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#627D98]">{item.summary}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#243B53]">{item.category_tag}</td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-[#EDF7F4] px-2.5 py-0.5 text-xs font-semibold text-[#095C47] uppercase">
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#486581]">
                    <div>Created: {formatPublishedDate(item.created_at)}</div>
                    {item.expires_at ? (
                      <div>Expires: {formatPublishedDate(item.expires_at)}</div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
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
                  No updates created yet.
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
