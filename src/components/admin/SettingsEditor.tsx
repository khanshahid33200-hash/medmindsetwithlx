'use client';

import { useState } from 'react';
import { saveWebsiteSettingsAction } from '@/lib/admin-actions';
import type { WebsiteSettings } from '@/types/database';

interface SettingsEditorProps {
  initialSettings: WebsiteSettings;
}

export function SettingsEditor({ initialSettings }: SettingsEditorProps) {
  const [settings, setSettings] = useState<WebsiteSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'favicon' | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleFileUpload(kind: 'logo' | 'favicon', file: File | undefined) {
    if (!file) return;
    setUploading(kind);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('kind', kind);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const json = (await res.json()) as { ok: boolean; url?: string; error?: string };

      if (!res.ok || !json.ok || !json.url) {
        setFeedback({ ok: false, text: json.error || 'Upload failed.' });
      } else {
        setSettings((prev) => ({
          ...prev,
          [kind === 'logo' ? 'logo_url' : 'favicon_url']: json.url,
        }));
        setFeedback({
          ok: true,
          text: `${kind === 'logo' ? 'Logo' : 'Favicon'} uploaded. Click Save Settings to publish.`,
        });
      }
    } catch {
      setFeedback({ ok: false, text: 'Network error uploading asset.' });
    } finally {
      setUploading(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await saveWebsiteSettingsAction({
      site_name: settings.site_name,
      tagline: settings.tagline,
      logo_url: settings.logo_url,
      favicon_url: settings.favicon_url,
      seo_title: settings.seo_title,
      seo_description: settings.seo_description,
      contact_email: settings.contact_email,
      contact_phone: settings.contact_phone,
      contact_location: settings.contact_location,
      whatsapp_url: settings.whatsapp_url,
      instagram_url: settings.instagram_url,
      youtube_url: settings.youtube_url,
      youtube_channel_handle: settings.youtube_channel_handle,
      youtube_channel_id: settings.youtube_channel_id,
      footer_about: settings.footer_about,
      footer_copyright: settings.footer_copyright,
    });

    setFeedback({ ok: res.ok, text: res.message });
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">Website Settings & SEO</h1>
          <p className="mt-1 text-sm text-[#486581]">
            Configure branding, logo, favicon, social links, contact info, SEO metadata, and footer.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#0D7A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      {feedback ? (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            feedback.ok
              ? 'border-[#BFE3D8] bg-[#EDF7F4] text-[#095C47]'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Brand Identity & Uploads */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-[#0B1F3A]">Brand Identity & Assets</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Website Name</label>
            <input
              type="text"
              required
              value={settings.site_name}
              onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Tagline</label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Logo URL or Upload</label>
            <input
              type="text"
              value={settings.logo_url || ''}
              onChange={(e) => setSettings({ ...settings, logo_url: e.target.value || null })}
              placeholder="https://... or upload below"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={(e) => handleFileUpload('logo', e.target.files?.[0])}
              className="mt-2 block w-full text-xs text-[#486581]"
            />
            {uploading === 'logo' ? (
              <p className="mt-1 text-xs text-[#0D7A5F]">Uploading logo...</p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Favicon URL or Upload
            </label>
            <input
              type="text"
              value={settings.favicon_url || ''}
              onChange={(e) => setSettings({ ...settings, favicon_url: e.target.value || null })}
              placeholder="https://... or upload below"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="file"
              accept="image/png,image/svg+xml,image/x-icon,image/webp"
              onChange={(e) => handleFileUpload('favicon', e.target.files?.[0])}
              className="mt-2 block w-full text-xs text-[#486581]"
            />
            {uploading === 'favicon' ? (
              <p className="mt-1 text-xs text-[#0D7A5F]">Uploading favicon...</p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Social Media & YouTube Config */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-[#0B1F3A]">Social Media & YouTube Sync</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">WhatsApp Group URL</label>
            <input
              type="url"
              required
              value={settings.whatsapp_url}
              onChange={(e) => setSettings({ ...settings, whatsapp_url: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Instagram URL</label>
            <input
              type="url"
              required
              value={settings.instagram_url}
              onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">YouTube Channel URL</label>
            <input
              type="url"
              required
              value={settings.youtube_url}
              onChange={(e) => setSettings({ ...settings, youtube_url: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              YouTube Handle & Channel ID
            </label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <input
                type="text"
                value={settings.youtube_channel_handle}
                onChange={(e) =>
                  setSettings({ ...settings, youtube_channel_handle: e.target.value })
                }
                placeholder="@med_mindsetwithlx"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={settings.youtube_channel_id || ''}
                onChange={(e) =>
                  setSettings({ ...settings, youtube_channel_id: e.target.value || null })
                }
                placeholder="UC... (optional)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Contact & SEO */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-[#0B1F3A]">Contact Information & SEO</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Contact Email</label>
            <input
              type="email"
              required
              value={settings.contact_email}
              onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Phone (Optional)</label>
            <input
              type="text"
              value={settings.contact_phone || ''}
              onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value || null })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Location</label>
            <input
              type="text"
              value={settings.contact_location || ''}
              onChange={(e) =>
                setSettings({ ...settings, contact_location: e.target.value || null })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">Default SEO Title</label>
          <input
            type="text"
            required
            value={settings.seo_title}
            onChange={(e) => setSettings({ ...settings, seo_title: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">
            Default SEO Description
          </label>
          <textarea
            rows={2}
            required
            value={settings.seo_description}
            onChange={(e) => setSettings({ ...settings, seo_description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Footer About</label>
            <textarea
              rows={2}
              value={settings.footer_about}
              onChange={(e) => setSettings({ ...settings, footer_about: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Footer Copyright</label>
            <textarea
              rows={2}
              value={settings.footer_copyright}
              onChange={(e) => setSettings({ ...settings, footer_copyright: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>
    </form>
  );
}
