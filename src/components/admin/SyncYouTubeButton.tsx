'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function SyncYouTubeButton() {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSync() {
    setSyncing(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/youtube-sync', { method: 'POST' });
      const json = (await res.json()) as {
        ok: boolean;
        source?: string;
        fetchedCount?: number;
        insertedCount?: number;
        updatedCount?: number;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setStatus({ ok: false, text: json.error || 'Sync failed.' });
      } else {
        setStatus({
          ok: true,
          text: `Synced via ${json.source?.toUpperCase()} — ${json.fetchedCount ?? 0} fetched (${json.insertedCount ?? 0} new, ${json.updatedCount ?? 0} updated).`,
        });
        router.refresh();
      }
    } catch {
      setStatus({ ok: false, text: 'Network error during YouTube sync.' });
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleSync}
        disabled={syncing}
        className="inline-flex items-center gap-2 rounded-lg bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
      >
        {syncing ? 'Synchronizing YouTube...' : 'Sync YouTube Now'}
      </button>
      {status ? (
        <p className={`text-xs font-medium ${status.ok ? 'text-[#095C47]' : 'text-red-700'}`}>
          {status.text}
        </p>
      ) : null}
    </div>
  );
}
