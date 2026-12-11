'use client';

import { useState } from 'react';
import { upsertWebsiteContentAction } from '@/lib/admin-actions';
import type {
  AboutIntroContent,
  FounderContent,
  LegalDocumentContent,
  SimpleSectionContent,
  WhatWeTeachContent,
} from '@/types/database';

interface AboutLegalEditorProps {
  initialIntro: AboutIntroContent;
  initialFounder: FounderContent;
  initialWhatWeTeach: WhatWeTeachContent;
  initialMission: SimpleSectionContent;
  initialVision: SimpleSectionContent;
  initialPrivacy: LegalDocumentContent;
  initialDisclaimer: LegalDocumentContent;
}

export function AboutLegalEditor({
  initialIntro,
  initialFounder,
  initialWhatWeTeach,
  initialMission,
  initialVision,
  initialPrivacy,
  initialDisclaimer,
}: AboutLegalEditorProps) {
  const [introHeading, setIntroHeading] = useState(initialIntro.heading);
  const [introParagraphs, setIntroParagraphs] = useState(initialIntro.paragraphs.join('\n\n'));

  const [founder, setFounder] = useState<FounderContent>(initialFounder);
  const [founderParagraphs, setFounderParagraphs] = useState(
    initialFounder.paragraphs.join('\n\n')
  );
  const [whatWeTeach, setWhatWeTeach] = useState<WhatWeTeachContent>(initialWhatWeTeach);
  const [mission, setMission] = useState(initialMission);
  const [vision, setVision] = useState(initialVision);
  const [privacy, setPrivacy] = useState(initialPrivacy);
  const [disclaimer, setDisclaimer] = useState(initialDisclaimer);

  const [saving, setSaving] = useState<string | null>(null);
  const [uploadingFounder, setUploadingFounder] = useState(false);
  const [feedback, setFeedback] = useState<{ key: string; ok: boolean; text: string } | null>(null);

  async function save(
    pageKey: 'about' | 'privacy_policy' | 'disclaimer',
    sectionKey: string,
    payload: Record<string, unknown>
  ) {
    const id = `${pageKey}.${sectionKey}`;
    setSaving(id);
    setFeedback(null);
    const res = await upsertWebsiteContentAction(pageKey, sectionKey, payload);
    setFeedback({ key: id, ok: res.ok, text: res.message });
    setSaving(null);
  }

  async function handleFounderPhotoUpload(file: File | undefined) {
    if (!file) return;
    setUploadingFounder(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('kind', 'founder-photo');

      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const json = (await res.json()) as { ok: boolean; url?: string; error?: string };

      if (!res.ok || !json.ok || !json.url) {
        setFeedback({ key: 'about.founder', ok: false, text: json.error || 'Upload failed.' });
      } else {
        setFounder((prev) => ({ ...prev, photoUrl: json.url || null }));
        setFeedback({
          key: 'about.founder',
          ok: true,
          text: 'Founder photograph uploaded. Click Save Founder to publish.',
        });
      }
    } catch {
      setFeedback({ key: 'about.founder', ok: false, text: 'Network error uploading photo.' });
    } finally {
      setUploadingFounder(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A]">About Us &amp; Legal Pages</h1>
        <p className="mt-1 text-sm text-[#486581]">
          Edit About MED MINDSET WITH LX, Meet Laxman Sir, What We Teach, Mission, Vision, Privacy
          Policy, and Disclaimer.
        </p>
      </div>

      {/* Platform Intro */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const paragraphs = introParagraphs
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean);
          save('about', 'intro', { heading: introHeading, paragraphs });
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">About Introduction</h2>
          <button
            type="submit"
            disabled={saving === 'about.intro'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47]"
          >
            {saving === 'about.intro' ? 'Saving...' : 'Save Intro'}
          </button>
        </div>
        <input
          type="text"
          value={introHeading}
          onChange={(e) => setIntroHeading(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <div>
          <label className="block text-xs text-[#486581]">
            Paragraphs (separate paragraphs with a blank line)
          </label>
          <textarea
            rows={5}
            value={introParagraphs}
            onChange={(e) => setIntroParagraphs(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        {feedback?.key === 'about.intro' ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      {/* Meet Laxman Sir (Founder) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const paragraphs = founderParagraphs
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean);
          save('about', 'founder', { ...founder, paragraphs });
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">About the Founder (Laxman Sir)</h2>
          <button
            type="submit"
            disabled={saving === 'about.founder'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47]"
          >
            {saving === 'about.founder' ? 'Saving...' : 'Save Founder'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Section Heading</label>
            <input
              type="text"
              value={founder.heading}
              onChange={(e) => setFounder({ ...founder, heading: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Name</label>
            <input
              type="text"
              value={founder.name}
              onChange={(e) => setFounder({ ...founder, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Designation</label>
            <input
              type="text"
              value={founder.designation}
              onChange={(e) => setFounder({ ...founder, designation: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Exams Cleared Label
            </label>
            <input
              type="text"
              value={founder.examsClearedLabel}
              onChange={(e) => setFounder({ ...founder, examsClearedLabel: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">AIR Label</label>
            <input
              type="text"
              value={founder.airLabel}
              onChange={(e) => setFounder({ ...founder, airLabel: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#243B53]">
            Founder Photograph URL or Upload
          </label>
          <input
            type="text"
            value={founder.photoUrl || ''}
            onChange={(e) => setFounder({ ...founder, photoUrl: e.target.value || null })}
            placeholder="https://... or upload below"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleFounderPhotoUpload(e.target.files?.[0])}
            className="mt-2 block w-full text-xs text-[#486581]"
          />
          {uploadingFounder ? (
            <p className="mt-1 text-xs text-[#0D7A5F]">Uploading photograph...</p>
          ) : null}
        </div>

        <div>
          <label className="block text-xs text-[#486581]">
            Founder Bio Paragraphs (blank line between paragraphs)
          </label>
          <textarea
            rows={5}
            value={founderParagraphs}
            onChange={(e) => setFounderParagraphs(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        {feedback?.key === 'about.founder' ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      {/* What We Teach */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save('about', 'what_we_teach', whatWeTeach as unknown as Record<string, unknown>);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">What We Teach Categories</h2>
          <button
            type="submit"
            disabled={saving === 'about.what_we_teach'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white"
          >
            {saving === 'about.what_we_teach' ? 'Saving...' : 'Save Teaching Categories'}
          </button>
        </div>

        <input
          type="text"
          value={whatWeTeach.heading}
          onChange={(e) => setWhatWeTeach({ ...whatWeTeach, heading: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="grid gap-4 md:grid-cols-2">
          {whatWeTeach.groups.map((group, idx) => (
            <div key={group.code} className="space-y-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
              <input
                type="text"
                value={group.title}
                onChange={(e) => {
                  const next = [...whatWeTeach.groups];
                  next[idx] = { ...group, title: e.target.value };
                  setWhatWeTeach({ ...whatWeTeach, groups: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <label className="block text-[11px] text-[#486581]">Comma-separated topics</label>
              <textarea
                rows={3}
                value={group.items.join(', ')}
                onChange={(e) => {
                  const next = [...whatWeTeach.groups];
                  next[idx] = {
                    ...group,
                    items: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  };
                  setWhatWeTeach({ ...whatWeTeach, groups: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        {feedback?.key === 'about.what_we_teach' ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      {/* Mission & Vision */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save('about', 'mission', mission as unknown as Record<string, unknown>);
          }}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Mission</h2>
            <button
              type="submit"
              disabled={saving === 'about.mission'}
              className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white"
            >
              {saving === 'about.mission' ? 'Saving...' : 'Save Mission'}
            </button>
          </div>
          <input
            type="text"
            value={mission.heading}
            onChange={(e) => setMission({ ...mission, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            value={mission.body}
            onChange={(e) => setMission({ ...mission, body: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          {feedback?.key === 'about.mission' ? (
            <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
              {feedback.text}
            </p>
          ) : null}
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            save('about', 'vision', vision as unknown as Record<string, unknown>);
          }}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Vision</h2>
            <button
              type="submit"
              disabled={saving === 'about.vision'}
              className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white"
            >
              {saving === 'about.vision' ? 'Saving...' : 'Save Vision'}
            </button>
          </div>
          <input
            type="text"
            value={vision.heading}
            onChange={(e) => setVision({ ...vision, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            value={vision.body}
            onChange={(e) => setVision({ ...vision, body: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          {feedback?.key === 'about.vision' ? (
            <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
              {feedback.text}
            </p>
          ) : null}
        </form>
      </div>

      {/* Privacy Policy */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save('privacy_policy', 'document', privacy as unknown as Record<string, unknown>);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">Privacy Policy (/privacy-policy)</h2>
          <button
            type="submit"
            disabled={saving === 'privacy_policy.document'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white"
          >
            {saving === 'privacy_policy.document' ? 'Saving...' : 'Save Privacy Policy'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            value={privacy.heading}
            onChange={(e) => setPrivacy({ ...privacy, heading: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={privacy.lastUpdated}
            onChange={(e) => setPrivacy({ ...privacy, lastUpdated: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={2}
          value={privacy.intro}
          onChange={(e) => setPrivacy({ ...privacy, intro: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="space-y-3">
          {privacy.sections.map((sec, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <input
                type="text"
                value={sec.title}
                onChange={(e) => {
                  const next = [...privacy.sections];
                  next[idx] = { ...sec, title: e.target.value };
                  setPrivacy({ ...privacy, sections: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <textarea
                rows={2}
                value={sec.body}
                onChange={(e) => {
                  const next = [...privacy.sections];
                  next[idx] = { ...sec, body: e.target.value };
                  setPrivacy({ ...privacy, sections: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        {feedback?.key === 'privacy_policy.document' ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>

      {/* Educational Disclaimer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save('disclaimer', 'document', disclaimer as unknown as Record<string, unknown>);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0B1F3A]">Educational Disclaimer (/disclaimer)</h2>
          <button
            type="submit"
            disabled={saving === 'disclaimer.document'}
            className="rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white"
          >
            {saving === 'disclaimer.document' ? 'Saving...' : 'Save Disclaimer'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            value={disclaimer.heading}
            onChange={(e) => setDisclaimer({ ...disclaimer, heading: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={disclaimer.lastUpdated}
            onChange={(e) => setDisclaimer({ ...disclaimer, lastUpdated: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={2}
          value={disclaimer.intro}
          onChange={(e) => setDisclaimer({ ...disclaimer, intro: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="space-y-3">
          {disclaimer.sections.map((sec, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <input
                type="text"
                value={sec.title}
                onChange={(e) => {
                  const next = [...disclaimer.sections];
                  next[idx] = { ...sec, title: e.target.value };
                  setDisclaimer({ ...disclaimer, sections: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
              <textarea
                rows={2}
                value={sec.body}
                onChange={(e) => {
                  const next = [...disclaimer.sections];
                  next[idx] = { ...sec, body: e.target.value };
                  setDisclaimer({ ...disclaimer, sections: next });
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        {feedback?.key === 'disclaimer.document' ? (
          <p className={`text-xs font-medium ${feedback.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
            {feedback.text}
          </p>
        ) : null}
      </form>
    </div>
  );
}
