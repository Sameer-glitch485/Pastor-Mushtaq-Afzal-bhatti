import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  formatDisplayDate,
  getSafeLocalMediaUrl,
  getSafeYouTubeEmbedUrl,
} from '../lib/format.ts';
import type { VideoMessage } from '../shared/types.ts';

export function MessageDetailPage() {
  const { slug = '' } = useParams();
  const [item, setItem] = useState<VideoMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    apiRequest<{ item: VideoMessage }>(`/api/public/messages/${encodeURIComponent(slug)}`)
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
        Loading message...
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <PageMeta
          title="Message Not Found — JUGNOO A RAY OF HOPE"
          description="The requested ministry message could not be found."
          canonicalPath={`/messages/${slug}/`}
          noIndex
        />
        <h1 className="font-serif text-4xl font-semibold text-[#091D50]">Message Not Found</h1>
        <p className="mt-3 text-sm text-[#4A5568]">
          This message may have been unpublished or the link may be incorrect.
        </p>
        <div className="mt-6">
          <Link
            to="/messages/"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#091D50] px-5 py-2 text-sm font-medium text-[#091D50] hover:bg-[#091D50] hover:text-[#F8F7F2]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Messages &amp; Videos</span>
          </Link>
        </div>
      </div>
    );
  }

  const embedUrl = item.youtube_id ? getSafeYouTubeEmbedUrl(item.youtube_id) : null;
  const thumb = getSafeLocalMediaUrl(item.thumbnail_url);

  return (
    <>
      <PageMeta
        title={`${item.title} — JUGNOO A RAY OF HOPE`}
        description={
          item.description
            ? item.description.slice(0, 158)
            : `${item.category} shared by Pastor Mushtaq Afzal Bhatti.`
        }
        canonicalPath={`/messages/${item.slug}/`}
      />

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Link
          to="/messages/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All Messages &amp; Videos</span>
        </Link>

        <header className="mt-6 border-b border-[#DEDAD0] pb-6">
          <p className="text-xs text-[#4A5568]">
            <span className="font-semibold text-[#8A6614]">{item.category}</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{formatDisplayDate(item.published_date)}</span>
            {item.bible_reference && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-[#142240]">{item.bible_reference}</span>
              </>
            )}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight text-[#091D50] sm:text-5xl">
            {item.title}
          </h1>
          <p className="mt-3 text-sm text-[#4A5568]">
            Pastor Mushtaq Afzal Bhatti · JUGNOO A RAY OF HOPE
          </p>
        </header>

        {embedUrl && (
          <div className="mt-8 border border-[#DEDAD0] bg-[#091D50] p-1">
            <div className="aspect-video w-full">
              <iframe
                src={embedUrl}
                title={item.title}
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </div>
        )}

        {!embedUrl && thumb && (
          <div className="mt-8 border border-[#DEDAD0] bg-white p-2">
            <img
              src={thumb}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="h-auto w-full object-contain"
            />
          </div>
        )}

        {item.description && (
          <div className="mt-8 max-w-prose whitespace-pre-line text-base leading-relaxed text-[#142240]">
            {item.description}
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#DEDAD0] pt-6">
          <Link
            to="/prayer-request/"
            className="text-sm font-medium text-[#091D50] underline decoration-[#D6A83D] underline-offset-4 hover:text-[#8A6614]"
          >
            Need prayer? Send a private prayer request
          </Link>
          <Link
            to="/invite-pastor/"
            className="text-sm font-medium text-[#091D50] underline decoration-[#DEDAD0] underline-offset-4 hover:decoration-[#091D50]"
          >
            Invite Pastor to share a message
          </Link>
        </div>
      </article>
    </>
  );
}
