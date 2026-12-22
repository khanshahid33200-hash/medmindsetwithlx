'use client';

import { useState } from 'react';

interface OfferTestOption {
  id: string;
  title: string;
  price_paise: number;
  status: string;
}

interface OfferRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price_paise: number;
  status: 'draft' | 'published' | 'closed';
  test_ids: string[];
  tests: Array<{ id: string; title: string; price_paise: number }>;
}

export function MtOffersManager({ tests }: { tests: OfferTestOption[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceInr, setPriceInr] = useState('15');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);

  async function loadOffers() {
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/mt/offers');
      const json = (await res.json()) as { offers?: OfferRow[]; error?: { message: string } };
      if (res.ok && json.offers) {
        setOffers(json.offers);
        setPriceDrafts(
          Object.fromEntries(
            json.offers.map((o) => [o.id, String(Math.round(o.price_paise / 100))])
          )
        );
      } else {
        setMsg({ ok: false, text: json.error?.message || 'Could not load offers.' });
      }
    } catch {
      setMsg({ ok: false, text: 'Network error loading offers.' });
    } finally {
      setLoading(false);
    }
  }

  function toggleTest(id: string) {
    setSelectedTestIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleCreateOffer(e: React.FormEvent) {
    e.preventDefault();
    if (selectedTestIds.length === 0) {
      setMsg({ ok: false, text: 'Select at least 1 test for this offer.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/mt/offers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          price_inr: Number(priceInr),
          test_ids: selectedTestIds,
          status,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message: string } };
      if (res.ok) {
        setTitle('');
        setDescription('');
        setSelectedTestIds([]);
        setMsg({ ok: true, text: 'Offer created successfully.' });
        await loadOffers();
      } else {
        setMsg({ ok: false, text: json.error?.message || 'Failed to create offer.' });
      }
    } catch {
      setMsg({ ok: false, text: 'Network error creating offer.' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleOfferStatus(offer: OfferRow) {
    const nextStatus = offer.status === 'published' ? 'closed' : 'published';
    setSaving(true);
    try {
      const res = await fetch('/api/admin/mt/offers', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: offer.id, status: nextStatus }),
      });
      if (res.ok) {
        await loadOffers();
      }
    } finally {
      setSaving(false);
    }
  }

  async function updateOfferPrice(offer: OfferRow) {
    const nextInr = Number(priceDrafts[offer.id] ?? '');
    if (!Number.isFinite(nextInr) || nextInr < 1) {
      setMsg({ ok: false, text: 'Enter a valid price (minimum ₹1).' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/mt/offers', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: offer.id, price_inr: nextInr }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message: string } };
      if (res.ok) {
        setMsg({ ok: true, text: `Updated "${offer.title}" price to ₹${nextInr}.` });
        await loadOffers();
      } else {
        setMsg({ ok: false, text: json.error?.message || 'Could not update price.' });
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteOffer(id: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/mt/offers?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await loadOffers();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0B1F3A]">
            Offers &amp; Multi-Test Pricing
          </h2>
          <p className="text-xs text-[#627D98]">
            Select 1 or multiple tests and set a special offer price for students.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !open;
            setOpen(next);
            if (next && offers.length === 0) void loadOffers();
          }}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
        >
          {open ? 'Hide Offers ▲' : 'Manage Offers & Combos ▼'}
        </button>
      </div>

      {open ? (
        <div className="mt-5 space-y-6 border-t border-slate-100 pt-5">
          {msg ? (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                msg.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {msg.text}
            </div>
          ) : null}

          <form onSubmit={(e) => void handleCreateOffer(e)} className="space-y-4 rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-bold text-[#0B1F3A] uppercase">Create New Offer</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#486581]">
                  Offer Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. NORCET Combo Offer"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#486581]">
                  Offer Price (₹ INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#486581]">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="published">Published (Live for Students)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#486581]">
                Short Description (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Unlock multiple tests together at a discounted price"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <p className="text-[11px] font-semibold text-[#486581]">
                Select Tests Included ({selectedTestIds.length} selected) *
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {tests.map((t) => {
                  const checked = selectedTestIds.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                        checked
                          ? 'border-[#0D7A5F] bg-[#EDF7F4] text-[#095C47]'
                          : 'border-slate-200 bg-white text-[#243B53]'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTest(t.id)}
                          className="h-3.5 w-3.5 accent-[#0D7A5F]"
                        />
                        {t.title}
                      </span>
                      <span className="text-[11px] text-[#627D98]">
                        ₹{(t.price_paise / 100).toFixed(0)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0D7A5F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#095C47] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Create Offer'}
            </button>
          </form>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#0B1F3A] uppercase">
                Existing Offers ({offers.length})
              </h3>
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadOffers()}
                className="text-xs font-semibold text-[#0D7A5F] hover:underline"
              >
                {loading ? 'Loading...' : '↻ Refresh'}
              </button>
            </div>
            {offers.length === 0 ? (
              <p className="mt-2 text-xs text-[#627D98]">No offers created yet.</p>
            ) : (
              <div className="mt-2 space-y-2">
                {offers.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0B1F3A]">
                        {o.title}{' '}
                        <span className="ml-1.5 rounded-full bg-[#EDF7F4] px-2 py-0.5 text-[11px] text-[#095C47]">
                          ₹{(o.price_paise / 100).toFixed(0)}
                        </span>
                        <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] uppercase text-[#486581]">
                          {o.status}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#627D98]">
                        Includes ({o.tests.length}):{' '}
                        {o.tests.map((t) => t.title).join(', ') || 'No tests'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] font-semibold text-[#486581]">₹</span>
                        <input
                          type="number"
                          min={1}
                          value={priceDrafts[o.id] ?? String(Math.round(o.price_paise / 100))}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({ ...prev, [o.id]: e.target.value }))
                          }
                          aria-label={`Price in INR for ${o.title}`}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#0B1F3A]"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void updateOfferPrice(o)}
                          className="rounded-lg bg-[#0B1F3A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#17355E] disabled:opacity-50"
                        >
                          Save Price
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void toggleOfferStatus(o)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-50"
                      >
                        {o.status === 'published' ? 'Close' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void deleteOffer(o.id)}
                        className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
