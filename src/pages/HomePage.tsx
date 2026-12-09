import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { useSite } from '../context/SiteContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDisplayDate, getSafeLocalMediaUrl } from '../lib/format.ts';
import type { DailyUpdate, MinistryEvent, PhotoItem, VideoMessage } from '../shared/types.ts';

interface HomePayload {
  latest_messages: VideoMessage[];
  latest_updates: DailyUpdate[];
  latest_photos: PhotoItem[];
  upcoming_events: MinistryEvent[];
}

export function HomePage() {
  const { settings, profile } = useSite();
  const [data, setData] = useState<HomePayload>({
    latest_messages: [],
    latest_updates: [],
    latest_photos: [],
    upcoming_events: [],
  });
  const [loading, setLoading] = useState(true);
  const [posterError, setPosterError] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<HomePayload>('/api/public/home')
      .then((res) => {
        if (active) {
          setData({
            latest_messages: res.latest_messages || [],
            latest_updates: res.latest_updates || [],
            latest_photos: res.latest_photos || [],
            upcoming_events: res.upcoming_events || [],
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const posterUrl = getSafeLocalMediaUrl(settings.poster_url);
  const showPoster = settings.show_poster_on_home && Boolean(posterUrl) && !posterError;

  return (
    <>
      <PageMeta
        title="JUGNOO A RAY OF HOPE — Independent Christian Ministry | Lahore, Pakistan"
        description="Independent Christian ministry led by Pastor Mushtaq Afzal Bhatti in Lahore, Pakistan. Share Faith, Serve People, Bring Hope through Bible preaching, worship, prayer, and service."
        canonicalPath="/"
      />

      {/* Hero Section — Balanced editorial 2-column showcase with the owner's supplied poster */}
      <section className="border-b border-[#DEDAD0] bg-[#F8F7F2]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className={showPoster ? 'lg:col-span-7' : 'mx-auto max-w-3xl text-center lg:col-span-12'}>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                {profile.ministry_type} <span aria-hidden="true">·</span> {settings.base_city}
              </p>

              <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.08] tracking-tight text-[#091D50] sm:text-5xl lg:text-[3.5rem]">
                {settings.brand_name}
              </h1>

              <p className="mt-4 font-serif text-2xl font-medium text-[#142240] sm:text-[1.7rem]">
                {profile.leader_name}
              </p>

              <p className="mt-2 text-sm font-medium text-[#8A6614]">{settings.tagline}</p>

              <p
                className={`mt-6 max-w-2xl text-base leading-relaxed text-[#334155] sm:text-[1.0625rem] ${
                  showPoster ? '' : 'mx-auto'
                }`}
              >
                {profile.short_intro}
              </p>

              <div
                className={`mt-8 flex flex-wrap items-center gap-3.5 ${
                  showPoster ? '' : 'justify-center'
                }`}
              >
                <Link
                  to="/messages/"
                  className="inline-flex min-h-[46px] items-center justify-center bg-[#091D50] px-6 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] whitespace-nowrap"
                >
                  Watch Messages
                </Link>
                <Link
                  to="/prayer-request/"
                  className="inline-flex min-h-[46px] items-center justify-center border border-[#091D50] bg-white px-6 py-2.5 text-sm font-medium text-[#091D50] transition-colors hover:bg-[#E8F2FF] whitespace-nowrap"
                >
                  Request Prayer
                </Link>
                <Link
                  to="/invite-pastor/"
                  className="inline-flex min-h-[46px] items-center justify-center border border-[#DEDAD0] bg-transparent px-5 py-2.5 text-sm font-medium text-[#091D50] transition-colors hover:border-[#091D50] hover:bg-white whitespace-nowrap"
                >
                  Invite Pastor
                </Link>
              </div>

              <div
                className={`mt-8 border-t border-[#DEDAD0] pt-5 text-xs text-[#4A5568] flex flex-wrap items-center gap-x-3 gap-y-1.5 ${
                  showPoster ? '' : 'justify-center'
                }`}
              >
                <span>Visiting different churches &amp; locations</span>
                <span aria-hidden="true">·</span>
                <span>Bible Preaching</span>
                <span aria-hidden="true">·</span>
                <span>Worship</span>
                <span aria-hidden="true">·</span>
                <span>Prayer</span>
                <span aria-hidden="true">·</span>
                <span>Community Service</span>
              </div>
            </div>

            {showPoster && posterUrl && (
              <div className="lg:col-span-5">
                <figure className="mx-auto max-w-md border border-[#DEDAD0] bg-white p-2.5 lg:max-w-none">
                  <img
                    src={posterUrl}
                    alt="JUGNOO A RAY OF HOPE ministry poster featuring Pastor Mushtaq Afzal Bhatti and 1 Peter 4:10"
                    referrerPolicy="no-referrer"
                    onError={() => setPosterError(true)}
                    className="h-auto w-full object-contain"
                  />
                  <figcaption className="mt-2.5 border-t border-[#ECE9E0] pt-2 text-center text-xs text-[#4A5568]">
                    {settings.brand_name} <span aria-hidden="true">·</span> {profile.leader_name}
                  </figcaption>
                </figure>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Scripture Pull Quote Band (verified text from supplied poster) */}
      <section className="border-b border-[#DEDAD0] bg-[#E8F2FF]/65">
        <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-14 lg:px-8">
          <div className="mx-auto mb-5 h-px w-12 bg-[#D6A83D]" aria-hidden="true" />
          <blockquote className="font-serif text-2xl italic leading-relaxed text-[#091D50] sm:text-3xl">
            “{settings.scripture_text}”
          </blockquote>
          <p className="mt-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#8A6614]">
            {settings.scripture_reference}
          </p>
        </div>
      </section>

      {/* About Preview */}
      <section className="border-b border-[#DEDAD0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                About the Ministry
              </p>
              <h2 className="mt-2.5 font-serif text-3xl font-semibold text-[#091D50] sm:text-4xl">
                {profile.leader_name}
              </h2>
              <p className="mt-2 text-sm text-[#4A5568]">
                {profile.ministry_type} <span aria-hidden="true">·</span> {settings.base_city}
              </p>
            </div>
            <div className="lg:col-span-8">
              <p className="max-w-2xl text-base leading-relaxed text-[#142240]">
                {profile.personal_introduction}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-6">
                <Link
                  to="/about-pastor/"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#091D50] underline decoration-[#D6A83D] decoration-2 underline-offset-4 transition-colors hover:text-[#8A6614]"
                >
                  <span>Read About Pastor</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/ministry/"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#091D50] underline decoration-[#DEDAD0] decoration-1 underline-offset-4 transition-colors hover:decoration-[#091D50]"
                >
                  <span>Explore Ministry Work</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Messages & Videos */}
      <section className="border-b border-[#DEDAD0] bg-[#F8F7F2]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                Word &amp; Worship
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#091D50] sm:text-4xl">
                Latest Messages &amp; Videos
              </h2>
            </div>
            <Link
              to="/messages/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614] whitespace-nowrap"
            >
              <span>View all messages</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="border border-[#DEDAD0] bg-white px-6 py-10 text-sm text-[#4A5568]">
              Loading messages...
            </div>
          ) : data.latest_messages.length === 0 ? (
            <EmptyState
              title="No messages have been published yet."
              description="Published Bible messages, sermons, worship, and prayer recordings added by Pastor Mushtaq Afzal Bhatti will appear here."
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {data.latest_messages.map((msg) => {
                const thumb = getSafeLocalMediaUrl(msg.thumbnail_url);
                return (
                  <article
                    key={msg.id}
                    className="flex flex-col border border-[#DEDAD0] bg-white transition-colors hover:border-[#091D50]/40"
                  >
                    {thumb && (
                      <Link to={`/messages/${msg.slug}/`} className="block aspect-video overflow-hidden bg-[#091D50]/5">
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
                      </p>
                      <h3 className="mt-2 font-serif text-2xl font-semibold leading-snug text-[#091D50]">
                        <Link to={`/messages/${msg.slug}/`} className="hover:underline">
                          {msg.title}
                        </Link>
                      </h3>
                      {msg.bible_reference && (
                        <p className="mt-1.5 text-xs font-medium text-[#334155]">
                          {msg.bible_reference}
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
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614]"
                        >
                          <span>{msg.youtube_id ? 'Watch message' : 'Read message'}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Latest Daily Updates */}
      <section className="border-b border-[#DEDAD0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                Ministry Journal
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#091D50] sm:text-4xl">
                Latest Daily Updates
              </h2>
            </div>
            <Link
              to="/updates/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614] whitespace-nowrap"
            >
              <span>View all updates</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="border border-[#DEDAD0] bg-[#F8F7F2] px-6 py-10 text-sm text-[#4A5568]">
              Loading updates...
            </div>
          ) : data.latest_updates.length === 0 ? (
            <EmptyState
              title="No daily updates have been published yet."
              description="Verified ministry updates published by the administrator will appear here."
            />
          ) : (
            <div className="divide-y divide-[#DEDAD0] border-y border-[#DEDAD0]">
              {data.latest_updates.map((upd) => (
                <article
                  key={upd.id}
                  className="grid gap-4 py-6 sm:grid-cols-12 sm:items-baseline"
                >
                  <p className="text-xs font-medium tabular-nums text-[#8A6614] sm:col-span-3">
                    {formatDisplayDate(upd.update_date)}
                  </p>
                  <div className="sm:col-span-9">
                    <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
                      <Link to={`/updates/${upd.slug}/`} className="hover:underline">
                        {upd.title}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-[#4A5568]">
                      {upd.content}
                    </p>
                    <Link
                      to={`/updates/${upd.slug}/`}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614]"
                    >
                      <span>Read update</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Photo Gallery Preview (real uploaded images only) */}
      <section className="border-b border-[#DEDAD0] bg-[#F8F7F2]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                Verified Photography
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#091D50] sm:text-4xl">
                Photo Gallery
              </h2>
            </div>
            <Link
              to="/gallery/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614] whitespace-nowrap"
            >
              <span>Open photo gallery</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="border border-[#DEDAD0] bg-white px-6 py-10 text-sm text-[#4A5568]">
              Loading gallery...
            </div>
          ) : data.latest_photos.length === 0 ? (
            <EmptyState
              title="No ministry photographs have been published yet."
              description="Only real photographs uploaded directly by JUGNOO A RAY OF HOPE are displayed here."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.latest_photos.map((photo) => {
                const src = getSafeLocalMediaUrl(photo.image_url);
                if (!src) return null;
                return (
                  <Link
                    key={photo.id}
                    to="/gallery/"
                    className="group block border border-[#DEDAD0] bg-white p-2"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#ECE9E0]">
                      <img
                        src={src}
                        alt={photo.alt_text}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="px-1 pt-2.5 pb-1">
                      <p className="text-xs text-[#4A5568]">
                        <span>{photo.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{formatDisplayDate(photo.photo_date)}</span>
                      </p>
                      {photo.caption && (
                        <p className="mt-1 line-clamp-2 text-sm text-[#142240]">{photo.caption}</p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Upcoming Events snapshot — only rendered if admin published real upcoming events */}
      {data.upcoming_events.length > 0 && (
        <section className="border-b border-[#DEDAD0] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                  Schedule
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold text-[#091D50]">
                  Upcoming Events
                </h2>
              </div>
              <Link
                to="/events/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614]"
              >
                <span>See all events</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="divide-y divide-[#DEDAD0] border-y border-[#DEDAD0]">
              {data.upcoming_events.map((ev) => (
                <div key={ev.id} className="grid gap-3 py-5 sm:grid-cols-12 sm:items-center">
                  <div className="text-sm font-medium tabular-nums text-[#8A6614] sm:col-span-3">
                    {formatDisplayDate(ev.event_date)}
                    {ev.event_time ? ` · ${ev.event_time}` : ''}
                  </div>
                  <div className="sm:col-span-6">
                    <p className="font-serif text-xl font-semibold text-[#091D50]">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-[#4A5568]">
                      {ev.event_type} · {ev.location}
                      {ev.host_organizer ? ` · Host: ${ev.host_organizer}` : ''}
                    </p>
                  </div>
                  <div className="sm:col-span-3 sm:text-right">
                    <Link
                      to="/events/"
                      className="text-sm font-medium text-[#091D50] hover:text-[#8A6614]"
                    >
                      Details →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Invitation & Private Prayer Dual Section */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-8 md:grid-cols-2">
            {/* Invitation */}
            <div className="flex flex-col border border-[#DEDAD0] bg-[#091D50] p-8 text-[#F8F7F2] sm:p-10">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D6A83D]">
                Ministry Invitations
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[#F8F7F2]">
                Invite Pastor Mushtaq Afzal Bhatti
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#E8F2FF]/90">
                Churches, fellowship groups, event organizers, and individuals may invite Pastor
                Mushtaq Afzal Bhatti for Bible preaching, worship services, prayer meetings, church
                programs, and special Christian events.
              </p>
              <div className="mt-auto pt-8">
                <Link
                  to="/invite-pastor/"
                  className="inline-flex min-h-[44px] items-center justify-center bg-[#D6A83D] px-6 py-2.5 text-sm font-semibold text-[#091D50] transition-colors hover:bg-[#E2B954] whitespace-nowrap"
                >
                  Send an Invitation
                </Link>
              </div>
            </div>

            {/* Private Prayer */}
            <div className="flex flex-col border border-[#DEDAD0] bg-[#E8F2FF]/70 p-8 text-[#142240] sm:p-10">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                Confidential Support
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[#091D50]">
                Send a Private Prayer Request
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#334155]">
                If you or your family would like prayer, you are welcome to share a private prayer
                request. All requests are stored privately for Pastor Mushtaq Afzal Bhatti and are
                never published on this website.
              </p>
              <div className="mt-auto pt-8">
                <Link
                  to="/prayer-request/"
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#091D50] bg-white px-6 py-2.5 text-sm font-semibold text-[#091D50] transition-colors hover:bg-[#091D50] hover:text-[#F8F7F2] whitespace-nowrap"
                >
                  Request Prayer Privately
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
