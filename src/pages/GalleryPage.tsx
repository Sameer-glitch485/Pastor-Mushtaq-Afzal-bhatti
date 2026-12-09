import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDisplayDate, getSafeLocalMediaUrl } from '../lib/format.ts';
import type { PhotoItem } from '../shared/types.ts';

export function GalleryPage() {
  const [items, setItems] = useState<PhotoItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ items: PhotoItem[] }>('/api/public/photos')
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load photographs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of items) {
      if (p.category) set.add(p.category);
    }
    return ['All', ...Array.from(set).sort()];
  }, [items]);

  const visiblePhotos = useMemo(() => {
    if (selectedCategory === 'All') return items;
    return items.filter((p) => p.category === selectedCategory);
  }, [items, selectedCategory]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visiblePhotos.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, visiblePhotos.length]);

  const activePhoto = lightboxIndex !== null ? visiblePhotos[lightboxIndex] : null;
  const activePhotoSrc = activePhoto ? getSafeLocalMediaUrl(activePhoto.image_url) : null;

  return (
    <>
      <PageMeta
        title="Photo Gallery — JUGNOO A RAY OF HOPE"
        description="Real ministry photographs published by JUGNOO A RAY OF HOPE from church visits, worship, prayer gatherings, and community service."
        canonicalPath="/gallery/"
      />

      <PageHeader
        kicker="Verified Photography"
        title="Photo Gallery"
        subtitle="Only real photographs uploaded directly by JUGNOO A RAY OF HOPE are shown on this page."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {categories.length > 1 && (
          <div
            role="group"
            aria-label="Filter photos by category"
            className="mb-10 flex flex-wrap gap-1.5 border-b border-[#DEDAD0] pb-6"
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setLightboxIndex(null);
                  }}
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
        )}

        {loading ? (
          <div className="border border-[#DEDAD0] bg-white p-10 text-sm text-[#4A5568]">
            Loading gallery...
          </div>
        ) : error ? (
          <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}</div>
        ) : visiblePhotos.length === 0 ? (
          <EmptyState
            title="No photographs have been published yet."
            description="JUGNOO A RAY OF HOPE does not display stock images or sample photos. Real ministry photographs uploaded by Pastor Mushtaq Afzal Bhatti will appear here."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePhotos.map((photo, idx) => {
              const src = getSafeLocalMediaUrl(photo.image_url);
              if (!src) return null;
              return (
                <figure key={photo.id} className="border border-[#DEDAD0] bg-white p-2.5">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`View full photograph: ${photo.alt_text}`}
                    className="group block aspect-[4/3] w-full overflow-hidden bg-[#ECE9E0] text-left"
                  >
                    <img
                      src={src}
                      alt={photo.alt_text}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </button>
                  <figcaption className="px-1 pt-3 pb-1">
                    <p className="text-xs text-[#4A5568]">
                      <span className="font-medium text-[#8A6614]">{photo.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{formatDisplayDate(photo.photo_date)}</span>
                      {photo.location && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{photo.location}</span>
                        </>
                      )}
                    </p>
                    {photo.caption && (
                      <p className="mt-1.5 text-sm leading-relaxed text-[#142240]">
                        {photo.caption}
                      </p>
                    )}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}
      </section>

      {/* Accessible Lightbox Dialog */}
      {activePhoto && activePhotoSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.alt_text}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#091D50]/92 p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl border border-[#E8F2FF]/20 bg-[#091D50] p-3 text-[#F8F7F2] sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-xs text-[#E8F2FF]/80 tabular-nums">
                Photo {(lightboxIndex ?? 0) + 1} of {visiblePhotos.length}
              </p>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close photograph viewer"
                className="inline-flex h-10 w-10 items-center justify-center border border-[#E8F2FF]/30 text-[#F8F7F2] hover:border-[#D6A83D] hover:text-[#D6A83D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex max-h-[70vh] items-center justify-center overflow-hidden bg-black/30">
              <img
                src={activePhotoSrc}
                alt={activePhoto.alt_text}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-[#D6A83D]">
                  {activePhoto.category} · {formatDisplayDate(activePhoto.photo_date)}
                  {activePhoto.location ? ` · ${activePhoto.location}` : ''}
                </p>
                {activePhoto.caption && (
                  <p className="mt-1 text-sm text-[#F8F7F2]">{activePhoto.caption}</p>
                )}
              </div>

              {visiblePhotos.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        ((lightboxIndex ?? 0) - 1 + visiblePhotos.length) % visiblePhotos.length
                      )
                    }
                    aria-label="Previous photograph"
                    className="inline-flex h-10 w-10 items-center justify-center border border-[#E8F2FF]/30 text-[#F8F7F2] hover:border-[#D6A83D]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(((lightboxIndex ?? 0) + 1) % visiblePhotos.length)
                    }
                    aria-label="Next photograph"
                    className="inline-flex h-10 w-10 items-center justify-center border border-[#E8F2FF]/30 text-[#F8F7F2] hover:border-[#D6A83D]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
