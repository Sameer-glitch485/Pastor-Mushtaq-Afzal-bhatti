import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDisplayDate, getSafeLocalMediaUrl } from '../lib/format.ts';
import type { HelpServiceUpdate } from '../shared/types.ts';

export function HelpPage() {
  const [updates, setUpdates] = useState<HelpServiceUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState(''); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ items: HelpServiceUpdate[] }>('/api/public/help-updates')
      .then((res) => {
        if (active) setUpdates(res.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirmation(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/public/help-inquiries', {
        method: 'POST',
        body: {
          name,
          contact_info: contactInfo,
          city,
          message,
          consent,
          website_url: websiteUrl,
        },
      });
      setConfirmation(res.message);
      setName('');
      setContactInfo('');
      setCity('');
      setMessage('');
      setConsent(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageMeta
        title="Help & Community Service — JUGNOO A RAY OF HOPE"
        description="Learn about the community service work of JUGNOO A RAY OF HOPE in Lahore, Pakistan, read verified updates, or send a private inquiry."
        canonicalPath="/help/"
      />

      <PageHeader
        kicker="Serving People"
        title="Help & Community Service"
        subtitle="Supporting people with care, encouragement, and practical community service as guided by Christian faith."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Verified Description & Updates */}
          <div className="space-y-10 lg:col-span-7">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
                Heart for Serving Others
              </h2>
              <p className="mt-4 max-w-prose text-base leading-relaxed text-[#142240]">
                Alongside Bible preaching, worship, and prayer, Pastor Mushtaq Afzal Bhatti is
                committed to helping people and taking part in community service through JUGNOO A
                RAY OF HOPE.
              </p>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#4A5568]">
                Please note: JUGNOO A RAY OF HOPE is an independent ministry led by one pastor based
                in Lahore, Pakistan. It does not claim registered charity status or fixed
                institutional funding, and submitting an inquiry does not guarantee financial
                assistance or specific services.
              </p>
            </div>

            <div className="border-t border-[#DEDAD0] pt-8">
              <h2 className="mb-6 font-serif text-3xl font-semibold text-[#091D50]">
                Verified Service Updates
              </h2>

              {loading ? (
                <div className="border border-[#DEDAD0] bg-white p-8 text-sm text-[#4A5568]">
                  Loading service updates...
                </div>
              ) : updates.length === 0 ? (
                <EmptyState
                  title="No community service updates have been published yet."
                  description="Only verified updates about real help and community service activities published by the administrator appear here."
                />
              ) : (
                <div className="space-y-6">
                  {updates.map((u) => {
                    const photo = getSafeLocalMediaUrl(u.photo_url);
                    return (
                      <article key={u.id} className="border border-[#DEDAD0] bg-white p-6">
                        {photo && (
                          <div className="mb-4 aspect-video overflow-hidden bg-[#ECE9E0]">
                            <img
                              src={photo}
                              alt={u.photo_alt || u.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <p className="text-xs text-[#4A5568]">
                          <span className="font-medium tabular-nums text-[#8A6614]">
                            {formatDisplayDate(u.activity_date)}
                          </span>
                          {u.location && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{u.location}</span>
                            </>
                          )}
                        </p>
                        <h3 className="mt-2 font-serif text-2xl font-semibold text-[#091D50]">
                          {u.title}
                        </h3>
                        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#142240]">
                          {u.content}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Private Help / Community Service Inquiry Form */}
          <div className="lg:col-span-5">
            <div className="border border-[#DEDAD0] bg-white p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
                Reach Out Privately
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5568]">
                If you would like to contact the ministry about a community service matter or
                request guidance, please use this private form. Submissions are viewed only by the
                administrator.
              </p>

              {confirmation && (
                <div
                  role="status"
                  className="mt-5 flex gap-3 border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <p>{confirmation}</p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 border border-red-300 bg-red-50 p-4 text-sm text-red-900"
                >
                  {error}
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
                {/* Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="help-website">Leave this blank</label>
                  <input
                    id="help-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="help-name" className="block text-sm font-medium text-[#091D50]">
                    Your Name <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="help-name"
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="help-contact"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Phone Number or Email <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="help-contact"
                    type="text"
                    required
                    maxLength={160}
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="e.g. +92 300 0000000"
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="help-city" className="block text-sm font-medium text-[#091D50]">
                    City / Area <span className="text-xs font-normal text-[#4A5568]">(optional)</span>
                  </label>
                  <input
                    id="help-city"
                    type="text"
                    maxLength={120}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="help-message"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Message <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    id="help-message"
                    rows={5}
                    required
                    minLength={5}
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1.5 block w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div className="flex items-start gap-2.5 pt-1">
                  <input
                    id="help-consent"
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#091D50]"
                  />
                  <label htmlFor="help-consent" className="text-xs leading-relaxed text-[#334155]">
                    I understand this inquiry will be stored privately for Pastor Mushtaq Afzal
                    Bhatti according to the{' '}
                    <Link to="/privacy-policy/" className="underline hover:text-[#091D50]">
                      Privacy Policy
                    </Link>
                    , and that financial assistance or response times are not guaranteed.
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center bg-[#091D50] px-5 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] disabled:opacity-60"
                >
                  {submitting ? 'Sending Privately...' : 'Submit Private Inquiry'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
