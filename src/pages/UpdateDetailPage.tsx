import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDisplayDate, getSafeLocalMediaUrl } from '../lib/format.ts';
import type { DailyUpdate } from '../shared/types.ts';

export function UpdateDetailPage() {
  const { slug = '' } = useParams();
  const [item, setItem] = useState<DailyUpdate | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    apiRequest<{ item: DailyUpdate }>(`/api/public/updates/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) setItem(res.item);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-sm text-[#4A5568] sm:px-6 lg:px-8">
        Loading update...
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <PageMeta
          title="Update Not Found — JUGNOO A RAY OF HOPE"
          description="The requested ministry update could not be found."
          canonicalPath={`/updates/${slug}/`}
          noIndex
        />
        <h1 className="font-serif text-4xl font-semibold text-[#091D50]">Update Not Found</h1>
        <p className="mt-3 text-sm text-[#4A5568]">
          This update may have been removed or unpublished.
        </p>
        <div className="mt-6">
          <Link
            to="/updates/"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#091D50] px-5 py-2 text-sm font-medium text-[#091D50] hover:bg-[#091D50] hover:text-[#F8F7F2]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Daily Updates</span>
          </Link>
        </div>
      </div>
    );
  }

  const photo = getSafeLocalMediaUrl(item.photo_url);

  return (
    <>
      <PageMeta
        title={`${item.title} — Daily Updates — JUGNOO A RAY OF HOPE`}
        description={item.content.slice(0, 158)}
        canonicalPath={`/updates/${item.slug}/`}
      />

      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Link
          to="/updates/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All Daily Updates</span>
        </Link>

        <header className="mt-6 border-b border-[#DEDAD0] pb-6">
          <p className="text-xs font-medium tabular-nums text-[#8A6614]">
            Daily Update · {formatDisplayDate(item.update_date)}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight text-[#091D50] sm:text-5xl">
            {item.title}
          </h1>
          <p className="mt-3 text-sm text-[#4A5568]">
            Pastor Mushtaq Afzal Bhatti · JUGNOO A RAY OF HOPE
          </p>
        </header>

        {photo && (
          <figure className="mt-8 border border-[#DEDAD0] bg-white p-2.5">
            <img
              src={photo}
              alt={item.photo_alt || item.title}
              referrerPolicy="no-referrer"
              className="h-auto w-full object-contain"
            />
            {item.photo_alt && (
              <figcaption className="mt-2 border-t border-[#ECE9E0] pt-2 text-xs text-[#4A5568]">
                {item.photo_alt}
              </figcaption>
            )}
          </figure>
        )}

        <div className="mt-8 max-w-prose whitespace-pre-line text-base leading-relaxed text-[#142240]">
          {item.content}
        </div>
      </article>
    </>
  );
}
