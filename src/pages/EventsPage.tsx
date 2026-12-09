import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDisplayDate, formatEventState } from '../lib/format.ts';
import type { EventState, MinistryEvent } from '../shared/types.ts';

type FilterState = 'all' | EventState;

export function EventsPage() {
  const [filter, setFilter] = useState<FilterState>('all');
  const [items, setItems] = useState<MinistryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const url =
      filter === 'all' ? '/api/public/events' : `/api/public/events?state=${filter}`;
    apiRequest<{ items: MinistryEvent[] }>(url)
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load events.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter]);

  const tabs: Array<{ key: FilterState; label: string }> = [
    { key: 'all', label: 'All Events' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  const grouped: Record<EventState, MinistryEvent[]> = {
    upcoming: items.filter((e) => e.event_state === 'upcoming'),
    completed: items.filter((e) => e.event_state === 'completed'),
    cancelled: items.filter((e) => e.event_state === 'cancelled'),
  };

  function renderEventCard(ev: MinistryEvent) {
    const stateColor =
      ev.event_state === 'upcoming'
        ? 'text-[#091D50]'
        : ev.event_state === 'completed'
        ? 'text-[#4A5568]'
        : 'text-red-800';

    return (
      <article
        key={ev.id}
        className={`border border-[#DEDAD0] bg-white p-6 sm:p-7 ${
          ev.event_state === 'cancelled' ? 'opacity-80' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <span className={`font-semibold uppercase tracking-wider ${stateColor}`}>
            {formatEventState(ev.event_state)}
          </span>
          <span aria-hidden="true" className="text-[#94A3B8]">·</span>
          <span className="font-medium text-[#8A6614]">{ev.event_type}</span>
          <span aria-hidden="true" className="text-[#94A3B8]">·</span>
          <span className="tabular-nums text-[#334155]">
            {formatDisplayDate(ev.event_date)}
            {ev.event_time ? ` at ${ev.event_time}` : ''}
          </span>
        </div>

        <h3
          className={`mt-2.5 font-serif text-2xl font-semibold text-[#091D50] sm:text-3xl ${
            ev.event_state === 'cancelled' ? 'line-through decoration-red-700/60' : ''
          }`}
        >
          {ev.title}
        </h3>

        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-[#334155]">
          <div>
            <dt className="inline font-medium text-[#091D50]">Location: </dt>
            <dd className="inline">{ev.location}</dd>
          </div>
          {ev.host_organizer && (
            <div>
              <dt className="inline font-medium text-[#091D50]">Host / Organizer: </dt>
              <dd className="inline">{ev.host_organizer}</dd>
            </div>
          )}
        </dl>

        {ev.description && (
          <p className="mt-4 max-w-prose whitespace-pre-line text-sm leading-relaxed text-[#4A5568]">
            {ev.description}
          </p>
        )}
      </article>
    );
  }

  return (
    <>
      <PageMeta
        title="Events — JUGNOO A RAY OF HOPE"
        description="View verified upcoming, completed, and cancelled ministry events, church visits, worship services, and prayer meetings."
        canonicalPath="/events/"
      />

      <PageHeader
        kicker="Ministry Schedule"
        title="Events"
        subtitle="Because JUGNOO A RAY OF HOPE visits different churches and locations without a fixed weekly building schedule, confirmed events are published here individually."
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="group"
          aria-label="Filter events by status"
          className="mb-10 flex flex-wrap gap-1.5 border-b border-[#DEDAD0] pb-6"
        >
          {tabs.map((t) => {
            const active = filter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                aria-pressed={active}
                className={`min-h-[40px] px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#091D50] text-[#F8F7F2]'
                    : 'border border-[#DEDAD0] bg-white text-[#142240] hover:border-[#091D50]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="border border-[#DEDAD0] bg-white p-10 text-sm text-[#4A5568]">
            Loading events...
          </div>
        ) : error ? (
          <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}</div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No events are currently listed."
            description="Only confirmed events added by Pastor Mushtaq Afzal Bhatti are published here. If you would like to invite the pastor for a church program or gathering, please submit an invitation."
            actionLabel="Invite Pastor"
            actionTo="/invite-pastor/"
          />
        ) : filter === 'all' ? (
          <div className="space-y-12">
            {(['upcoming', 'completed', 'cancelled'] as EventState[]).map((stateKey) => {
              const group = grouped[stateKey];
              if (group.length === 0) return null;
              return (
                <div key={stateKey}>
                  <h2 className="mb-4 border-b border-[#DEDAD0] pb-2 font-serif text-2xl font-semibold text-[#091D50]">
                    {formatEventState(stateKey)} Events ({group.length})
                  </h2>
                  <div className="space-y-4">{group.map(renderEventCard)}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">{items.map(renderEventCard)}</div>
        )}

        <div className="mt-12 border border-[#DEDAD0] bg-[#E8F2FF]/55 p-6 sm:flex sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
              Planning a Church Program or Prayer Gathering?
            </h2>
            <p className="mt-1.5 text-sm text-[#334155]">
              Submit an invitation request for Pastor Mushtaq Afzal Bhatti to review privately.
            </p>
          </div>
          <Link
            to="/invite-pastor/"
            className="mt-4 inline-flex min-h-[44px] items-center justify-center bg-[#091D50] px-5 py-2.5 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70] sm:mt-0 whitespace-nowrap"
          >
            Invite Pastor
          </Link>
        </div>
      </section>
    </>
  );
}
