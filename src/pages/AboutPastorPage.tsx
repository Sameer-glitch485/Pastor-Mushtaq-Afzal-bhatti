import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { useSite } from '../context/SiteContext.tsx';
import { getSafeLocalMediaUrl } from '../lib/format.ts';

export function AboutPastorPage() {
  const { settings, profile } = useSite();
  const [posterError, setPosterError] = useState(false);
  const posterUrl = getSafeLocalMediaUrl(settings.poster_url);
  const showPoster = settings.show_poster_on_about && Boolean(posterUrl) && !posterError;

  return (
    <>
      <PageMeta
        title="About Pastor Mushtaq Afzal Bhatti — JUGNOO A RAY OF HOPE"
        description="Verified biography and ministry profile of Pastor Mushtaq Afzal Bhatti, independent Christian minister based in Lahore, Pakistan."
        canonicalPath="/about-pastor/"
      />

      <PageHeader
        kicker="Ministry Leadership"
        title={profile.leader_name}
        subtitle={`${profile.ministry_type} · Based in ${settings.base_city}`}
      />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Main Biography Column */}
          <div className="space-y-10 lg:col-span-7">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Introduction</h2>
              <p className="mt-4 max-w-prose whitespace-pre-line text-base leading-relaxed text-[#142240]">
                {profile.personal_introduction}
              </p>
            </div>

            <div className="border-t border-[#DEDAD0] pt-8">
              <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
                Current Ministry Involvement
              </h2>
              <ul className="mt-5 divide-y divide-[#ECE9E0] border-y border-[#ECE9E0] text-sm sm:text-base">
                {[
                  'Visits and serves in different churches and locations.',
                  'Shares Bible messages and preaching.',
                  'Participates in or leads worship when invited.',
                  'Participates in prayer gatherings and private prayer support.',
                  'Helps people and performs community service.',
                  'Available by invitation from churches, organizers, and individuals for Christian events and programs.',
                ].map((line, i) => (
                  <li key={i} className="flex gap-4 py-3.5 text-[#142240]">
                    <span className="font-serif text-lg font-semibold tabular-nums text-[#8A6614]">
                      0{i + 1}.
                    </span>
                    <span className="leading-relaxed">{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-[#DEDAD0] bg-[#E8F2FF]/60 p-6 sm:p-8">
              <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
                Independent Visiting Ministry
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#334155] sm:text-base">
                {settings.brand_name} is an independent Christian ministry led by Pastor Mushtaq
                Afzal Bhatti. The ministry does not currently own or operate a permanent church
                building, fixed street address, or regular weekly congregation schedule. Pastor
                Mushtaq serves across different churches and locations as invited. While a church
                may be established in the future, it is not presented as an existing facility.
              </p>
            </div>

            {/* Verified Education — ONLY displayed when administrator enters and approves it */}
            {profile.education && (
              <div className="border-t border-[#DEDAD0] pt-8">
                <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Education</h2>
                <dl className="mt-4 divide-y divide-[#ECE9E0] border-y border-[#ECE9E0] text-sm sm:text-base">
                  {profile.education.degree && (
                    <div className="grid gap-1 py-3 sm:grid-cols-3">
                      <dt className="font-medium text-[#4A5568]">Degree</dt>
                      <dd className="text-[#142240] sm:col-span-2">{profile.education.degree}</dd>
                    </div>
                  )}
                  {profile.education.subject && (
                    <div className="grid gap-1 py-3 sm:grid-cols-3">
                      <dt className="font-medium text-[#4A5568]">Subject / Field</dt>
                      <dd className="text-[#142240] sm:col-span-2">{profile.education.subject}</dd>
                    </div>
                  )}
                  {profile.education.institution && (
                    <div className="grid gap-1 py-3 sm:grid-cols-3">
                      <dt className="font-medium text-[#4A5568]">Institution</dt>
                      <dd className="text-[#142240] sm:col-span-2">
                        {profile.education.institution}
                      </dd>
                    </div>
                  )}
                  {profile.education.year && (
                    <div className="grid gap-1 py-3 sm:grid-cols-3">
                      <dt className="font-medium text-[#4A5568]">Year</dt>
                      <dd className="tabular-nums text-[#142240] sm:col-span-2">
                        {profile.education.year}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            {/* Verified Ministry History — ONLY displayed when approved */}
            {profile.ministry_history && (
              <div className="border-t border-[#DEDAD0] pt-8">
                <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
                  Ministry History
                </h2>
                <p className="mt-4 max-w-prose whitespace-pre-line text-base leading-relaxed text-[#142240]">
                  {profile.ministry_history}
                </p>
              </div>
            )}

            {/* Additional Verified Details — ONLY displayed when approved */}
            {profile.additional_details && (
              <div className="border-t border-[#DEDAD0] pt-8">
                <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
                  Additional Verified Details
                </h2>
                <p className="mt-4 max-w-prose whitespace-pre-line text-base leading-relaxed text-[#142240]">
                  {profile.additional_details}
                </p>
              </div>
            )}
          </div>

          {/* Sidebar Column */}
          <aside className="space-y-6 lg:col-span-5">
            {showPoster && posterUrl && (
              <figure className="border border-[#DEDAD0] bg-white p-2.5">
                <img
                  src={posterUrl}
                  alt="Official JUGNOO A RAY OF HOPE poster showing Pastor Mushtaq Afzal Bhatti"
                  referrerPolicy="no-referrer"
                  onError={() => setPosterError(true)}
                  className="h-auto w-full object-contain"
                />
                <figcaption className="mt-2.5 border-t border-[#ECE9E0] pt-2 text-xs text-[#4A5568]">
                  {profile.leader_name} · {settings.brand_name}
                </figcaption>
              </figure>
            )}

            <div className="border border-[#DEDAD0] bg-white p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#091D50]">Verified Summary</h2>
              <dl className="mt-4 divide-y divide-[#ECE9E0] text-sm">
                <div className="py-3">
                  <dt className="text-xs text-[#4A5568]">Name</dt>
                  <dd className="mt-0.5 font-medium text-[#091D50]">{profile.leader_name}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-[#4A5568]">Ministry</dt>
                  <dd className="mt-0.5 font-medium text-[#091D50]">{settings.brand_name}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-[#4A5568]">Type</dt>
                  <dd className="mt-0.5 text-[#142240]">{profile.ministry_type}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-[#4A5568]">Base City</dt>
                  <dd className="mt-0.5 text-[#142240]">{settings.base_city}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-[#4A5568]">Where He Serves</dt>
                  <dd className="mt-0.5 text-[#142240]">
                    Different churches, fellowships, and locations by invitation
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-col gap-2.5">
                <Link
                  to="/invite-pastor/"
                  className="inline-flex min-h-[44px] items-center justify-center bg-[#091D50] px-4 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70]"
                >
                  Invite Pastor to Your Event
                </Link>
                <Link
                  to="/prayer-request/"
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#091D50] px-4 py-2.5 text-sm font-medium text-[#091D50] transition-colors hover:bg-[#E8F2FF]"
                >
                  Send a Private Prayer Request
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
