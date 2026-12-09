import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDisplayDate, getSafeLocalMediaUrl } from '../lib/format.ts';
import type { DailyUpdate } from '../shared/types.ts';

export function UpdatesPage() {
  const [items, setItems] = useState<DailyUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ items: DailyUpdate[] }>('/api/public/updates')
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load daily updates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageMeta
        title="Daily Updates — JUGNOO A RAY OF HOPE"
        description="Read verified daily ministry updates published by Pastor Mushtaq Afzal Bhatti at JUGNOO A RAY OF HOPE."
        canonicalPath="/updates/"
      />

      <PageHeader
        kicker="Ministry Journal"
        title="Daily Updates"
        subtitle="Newest published ministry announcements, reflections, and field updates first."
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="border border-[#DEDAD0] bg-white p-10 text-sm text-[#4A5568]">
            Loading daily updates...
          </div>
        ) : error ? (
          <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}</div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No daily updates have been published yet."
            description="When Pastor Mushtaq Afzal Bhatti publishes a ministry update, it will appear here with its own dedicated page."
          />
        ) : (
          <div className="space-y-6">
            {items.map((upd) => {
              const photo = getSafeLocalMediaUrl(upd.photo_url);
              return (
                <article
                  key={upd.id}
                  className="grid gap-6 border border-[#DEDAD0] bg-white p-6 sm:grid-cols-12 sm:p-8"
                >
                  {photo && (
                    <Link
                      to={`/updates/${upd.slug}/`}
                      className="block aspect-[4/3] overflow-hidden bg-[#ECE9E0] sm:col-span-4"
                    >
                      <img
                        src={photo}
                        alt={upd.photo_alt || upd.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  )}
                  <div className={photo ? 'sm:col-span-8' : 'sm:col-span-12'}>
                    <p className="text-xs font-medium tabular-nums text-[#8A6614]">
                      {formatDisplayDate(upd.update_date)}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-semibold text-[#091D50]">
                      <Link to={`/updates/${upd.slug}/`} className="hover:underline">
                        {upd.title}
                      </Link>
                    </h2>
                    <p className="mt-3 line-clamp-4 max-w-prose text-sm leading-relaxed text-[#4A5568] sm:text-base">
                      {upd.content}
                    </p>
                    <Link
                      to={`/updates/${upd.slug}/`}
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#091D50] hover:text-[#8A6614]"
                    >
                      <span>Read full update</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
