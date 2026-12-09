import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDisplayDate, getSafeLocalMediaUrl } from '../lib/format.ts';
import { MESSAGE_CATEGORIES, type VideoMessage } from '../shared/types.ts';

export function MessagesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [items, setItems] = useState<VideoMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const query =
      selectedCategory === 'All'
        ? '/api/public/messages'
        : `/api/public/messages?category=${encodeURIComponent(selectedCategory)}`;

    apiRequest<{ items: VideoMessage[] }>(query)
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load messages.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const categories = ['All', ...MESSAGE_CATEGORIES];

  return (
    <>
      <PageMeta
        title="Messages & Videos — JUGNOO A RAY OF HOPE"
        description="Watch and read published Bible messages, sermons, worship, and prayer recordings from Pastor Mushtaq Afzal Bhatti."
        canonicalPath="/messages/"
      />

      <PageHeader
        kicker="Word & Worship"
        title="Messages & Videos"
        subtitle="Published Bible messages, sermons, worship, prayer, and special messages shared by Pastor Mushtaq Afzal Bhatti."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Interactive category filter controls */}
        <div
          role="group"
          aria-label="Filter messages by category"
          className="mb-10 flex flex-wrap gap-1.5 border-b border-[#DEDAD0] pb-6"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`min-h-[40px] px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#091D50] text-[#F8F7F2]'
                    : 'border border-[#DEDAD0] bg-white text-[#142240] hover:border-[#091D50]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="border border-[#DEDAD0] bg-white p-10 text-sm text-[#4A5568]">
            Loading messages...
          </div>
        ) : error ? (
          <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}</div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No messages have been published yet."
            description={
              selectedCategory === 'All'
                ? 'When Pastor Mushtaq Afzal Bhatti publishes a real Bible message or video, it will appear on this page.'
                : `No published items were found under “${selectedCategory}”.`
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((msg) => {
              const thumb = getSafeLocalMediaUrl(msg.thumbnail_url);
              return (
                <article
                  key={msg.id}
                  className="flex flex-col border border-[#DEDAD0] bg-white transition-colors hover:border-[#091D50]/45"
                >
                  {thumb && (
                    <Link
                      to={`/messages/${msg.slug}/`}
                      className="block aspect-video overflow-hidden bg-[#ECE9E0]"
                    >
                      <img
                        src={thumb}
                        alt={msg.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs text-[#4A5568]">
                      <span className="font-medium text-[#8A6614]">{msg.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{formatDisplayDate(msg.published_date)}</span>
                      {msg.video_source === 'youtube' && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>YouTube Video</span>
                        </>
                      )}
                    </p>
                    <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug text-[#091D50]">
                      <Link to={`/messages/${msg.slug}/`} className="hover:underline">
                        {msg.title}
                      </Link>
                    </h2>
                    {msg.bible_reference && (
                      <p className="mt-1.5 text-xs font-medium text-[#334155]">
                        Scripture: {msg.bible_reference}
                      </p>
                    )}
                    {msg.description && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#4A5568]">
                        {msg.description}
                      </p>
                    )}
                    <div className="mt-auto pt-5">
                      <Link
                        to={`/messages/${msg.slug}/`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#091D50] hover:text-[#8A6614]"
                      >
                        <span>{msg.youtube_id ? 'Open & Watch' : 'Read Message'}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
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
