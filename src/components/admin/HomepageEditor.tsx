'use client';

import Link from 'next/link';
import { useState } from 'react';
import { upsertWebsiteContentAction } from '@/lib/admin-actions';
import type {
  CommunityContent,
  HeroContent,
  WhyChooseUsContent,
} from '@/types/database';

interface HomepageEditorProps {
  initialHero: HeroContent;
  initialWhyChooseUs: WhyChooseUsContent;
  initialCommunity: CommunityContent;
}

export function HomepageEditor({
  initialHero,
  initialWhyChooseUs,
  initialCommunity,
}: HomepageEditorProps) {
  const [hero, setHero] = useState<HeroContent>(initialHero);
  const [whyChooseUs, setWhyChooseUs] = useState<WhyChooseUsContent>(initialWhyChooseUs);
  const [community, setCommunity] = useState<CommunityContent>(initialCommunity);

  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [status, setStatus] = useState<{ section: string; ok: boolean; text: string } | null>(
    null
  );

  async function saveSection(
    sectionKey: string,
    payload: Record<string, unknown>,
    label: string
  ) {
    setSavingSection(sectionKey);
    setStatus(null);
    const res = await upsertWebsiteContentAction('home', sectionKey, payload);
    setStatus({ section: sectionKey, ok: res.ok, text: `${label}: ${res.message}` });
    setSavingSection(null);
  }

  async function handleTeacherPhotoUpload(file: File | undefined) {
    if (!file) return;
    setUploadingPhoto(true);
    setStatus(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('kind', 'teacher-photo');

      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const json = (await res.json()) as { ok: boolean; url?: string; error?: string };

      if (!res.ok || !json.ok || !json.url) {
        setStatus({ section: 'hero', ok: false, text: json.error || 'Photo upload failed.' });
      } else {
        setHero((prev) => ({ ...prev, teacherPhotoUrl: json.url || null }));
        setStatus({
          section: 'hero',
          ok: true,
          text: 'Teacher photograph uploaded. Click Save Hero to publish.',
        });
      }
    } catch {
      setStatus({ section: 'hero', ok: false, text: 'Network error uploading photograph.' });
    } finally {
      setUploadingPhoto(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">Homepage Management</h1>
          <p className="mt-1 text-sm text-[#486581]">
            Edit hero content, Laxman Sir&apos;s photograph, Why Choose Us points, and Community copy.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/mrshahidbabu/videos"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            Featured Videos
          </Link>
          <Link
            href="/mrshahidbabu/test-series"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            Test Series Cards
          </Link>
        </div>
      </div>

      {/* Hero Section */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveSection('hero', hero as unknown as Record<string, unknown>, 'Hero section');
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">1. Hero Section &amp; Teacher Photo</h2>
          <button
            type="submit"
            disabled={savingSection === 'hero'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
          >
            {savingSection === 'hero' ? 'Saving...' : 'Save Hero'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Small Label</label>
            <input
              type="text"
              value={hero.eyebrow}
              onChange={(e) => setHero({ ...hero, eyebrow: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Hero Heading</label>
            <input
              type="text"
              required
              value={hero.heading}
              onChange={(e) => setHero({ ...hero, heading: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">Hero Description</label>
          <textarea
            rows={3}
            required
            value={hero.description}
            onChange={(e) => setHero({ ...hero, description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Primary CTA Text</label>
            <input
              type="text"
              value={hero.primaryButtonLabel}
              onChange={(e) => setHero({ ...hero, primaryButtonLabel: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Primary CTA Destination
            </label>
            <input
              type="text"
              value={hero.primaryButtonHref}
              onChange={(e) => setHero({ ...hero, primaryButtonHref: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Teacher Photograph URL or Upload
            </label>
            <input
              type="text"
              value={hero.teacherPhotoUrl || ''}
              onChange={(e) =>
                setHero({ ...hero, teacherPhotoUrl: e.target.value || null })
              }
              placeholder="https://... or upload below"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleTeacherPhotoUpload(e.target.files?.[0])}
              className="mt-2 block w-full text-xs text-[#486581]"
            />
            {uploadingPhoto ? (
              <p className="mt-1 text-xs text-[#0D7A5F]">Uploading photograph...</p>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Teacher Portrait Caption
            </label>
            <input
              type="text"
              value={hero.teacherCaption}
              onChange={(e) => setHero({ ...hero, teacherCaption: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <label className="mt-3 block text-xs font-semibold text-[#243B53]">
              Brief About Laxman Sir (Hero)
            </label>
            <textarea
              rows={2}
              value={hero.teacherBrief || ''}
              onChange={(e) => setHero({ ...hero, teacherBrief: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-[#243B53]">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={hero.showYoutubeLink}
                  onChange={(e) => setHero({ ...hero, showYoutubeLink: e.target.checked })}
                />
                Show YouTube
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={hero.showInstagramLink}
                  onChange={(e) => setHero({ ...hero, showInstagramLink: e.target.checked })}
                />
                Show Instagram
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={hero.showWhatsappLink}
                  onChange={(e) => setHero({ ...hero, showWhatsappLink: e.target.checked })}
                />
                Show WhatsApp
              </label>
            </div>
          </div>
        </div>

        {status?.section === 'hero' ? (
          <p className={`text-xs font-medium ${status.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {status.text}
          </p>
        ) : null}
      </form>

      {/* Why Choose Us Section */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveSection(
            'why_choose_us',
            whyChooseUs as unknown as Record<string, unknown>,
            'Why Learn With Us'
          );
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">
            2. Why Learn With MED MINDSET WITH LX
          </h2>
          <button
            type="submit"
            disabled={savingSection === 'why_choose_us'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47]"
          >
            {savingSection === 'why_choose_us' ? 'Saving...' : 'Save Section'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Heading</label>
            <input
              type="text"
              value={whyChooseUs.heading}
              onChange={(e) => setWhyChooseUs({ ...whyChooseUs, heading: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Description</label>
            <input
              type="text"
              value={whyChooseUs.description}
              onChange={(e) => setWhyChooseUs({ ...whyChooseUs, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {whyChooseUs.points.map((point, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
              <p className="text-xs font-bold text-[#0B1F3A]">Point 0{idx + 1}</p>
              <input
                type="text"
                value={point.title}
                onChange={(e) => {
                  const next = [...whyChooseUs.points];
                  next[idx] = { ...point, title: e.target.value };
                  setWhyChooseUs({ ...whyChooseUs, points: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <textarea
                rows={3}
                value={point.description}
                onChange={(e) => {
                  const next = [...whyChooseUs.points];
                  next[idx] = { ...point, description: e.target.value };
                  setWhyChooseUs({ ...whyChooseUs, points: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        {status?.section === 'why_choose_us' ? (
          <p className={`text-xs font-medium ${status.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {status.text}
          </p>
        ) : null}
      </form>

      {/* Community Section */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveSection(
            'community',
            community as unknown as Record<string, unknown>,
            'Community section'
          );
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">3. Join Our Community Section</h2>
          <button
            type="submit"
            disabled={savingSection === 'community'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47]"
          >
            {savingSection === 'community' ? 'Saving...' : 'Save Community'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Heading</label>
            <input
              type="text"
              value={community.heading}
              onChange={(e) => setCommunity({ ...community, heading: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Description</label>
            <input
              type="text"
              value={community.description}
              onChange={(e) => setCommunity({ ...community, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">YouTube Card Copy</label>
            <textarea
              rows={2}
              value={community.youtubeDescription}
              onChange={(e) =>
                setCommunity({ ...community, youtubeDescription: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Instagram Card Copy
            </label>
            <textarea
              rows={2}
              value={community.instagramDescription}
              onChange={(e) =>
                setCommunity({ ...community, instagramDescription: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              WhatsApp Card Copy
            </label>
            <textarea
              rows={2}
              value={community.whatsappDescription}
              onChange={(e) =>
                setCommunity({ ...community, whatsappDescription: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {status?.section === 'community' ? (
          <p className={`text-xs font-medium ${status.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {status.text}
          </p>
        ) : null}
      </form>
    </div>
  );
}
