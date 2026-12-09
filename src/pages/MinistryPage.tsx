import { Link } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { useSite } from '../context/SiteContext.tsx';

export function MinistryPage() {
  const { settings, profile } = useSite();

  return (
    <>
      <PageMeta
        title="Ministry — JUGNOO A RAY OF HOPE"
        description="Explore the ministry work of JUGNOO A RAY OF HOPE: Bible preaching, worship ministry, prayer gatherings, community service, and visits to churches."
        canonicalPath="/ministry/"
      />

      <PageHeader
        kicker="Our Calling & Service"
        title="Ministry Work"
        subtitle={`${settings.brand_name} serves across churches and locations from ${settings.base_city}. ${settings.tagline}.`}
      />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-3xl">
          <p className="text-base leading-relaxed text-[#142240] sm:text-lg">
            Led by {profile.leader_name}, {settings.brand_name} is an independent Christian
            ministry dedicated to sharing faith, encouraging believers, praying with people, and
            serving neighbors in practical ways. Because this is an independent visiting ministry
            without a permanent church building or fixed weekly congregation, ministry takes place
            in different churches, homes, prayer gatherings, and Christian events wherever invited.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {profile.ministry_sections.map((section, idx) => (
            <article
              key={section.id}
              className="flex flex-col border border-[#DEDAD0] bg-white p-7 sm:p-8"
            >
              <p className="font-serif text-lg font-semibold tabular-nums text-[#8A6614]">
                {String(idx + 1).padStart(2, '0')}.
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#091D50] sm:text-[1.75rem]">
                {section.title}
              </h2>
              {section.summary && (
                <p className="mt-2.5 text-sm font-medium text-[#334155]">{section.summary}</p>
              )}
              <p className="mt-3 text-sm leading-relaxed text-[#4A5568] sm:text-[0.95rem]">
                {section.details}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-14 border border-[#DEDAD0] bg-[#E8F2FF]/65 p-8 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
                Partner in Prayer or Invite the Ministry
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#334155] sm:text-base">
                Churches, organizers, and believers may submit an invitation for an upcoming
                service or gathering, or share a confidential prayer request at any time.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/invite-pastor/"
                className="inline-flex min-h-[44px] items-center justify-center bg-[#091D50] px-6 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] whitespace-nowrap"
              >
                Invite Pastor
              </Link>
              <Link
                to="/prayer-request/"
                className="inline-flex min-h-[44px] items-center justify-center border border-[#091D50] bg-white px-6 py-2.5 text-sm font-medium text-[#091D50] transition-colors hover:bg-[#091D50] hover:text-[#F8F7F2] whitespace-nowrap"
              >
                Request Prayer
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
