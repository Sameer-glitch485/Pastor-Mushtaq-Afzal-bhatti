import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';
import { todayIsoDate } from '../lib/format.ts';
import { INVITATION_SERVICES } from '../shared/types.ts';

export function InvitePastorPage() {
  const [requesterName, setRequesterName] = useState('');
  const [organization, setOrganization] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [venue, setVenue] = useState('');
  const [requestedService, setRequestedService] = useState(INVITATION_SERVICES[0]);
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [additionalMessage, setAdditionalMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState(''); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirmation(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/public/invitations', {
        method: 'POST',
        body: {
          requester_name: requesterName,
          organization,
          contact_number: contactNumber,
          email,
          city,
          venue,
          requested_service: requestedService,
          preferred_date: preferredDate,
          preferred_time: preferredTime,
          additional_message: additionalMessage,
          consent,
          website_url: websiteUrl,
        },
      });
      setConfirmation(res.message);
      setRequesterName('');
      setOrganization('');
      setContactNumber('');
      setEmail('');
      setCity('');
      setVenue('');
      setRequestedService(INVITATION_SERVICES[0]);
      setPreferredDate('');
      setPreferredTime('');
      setAdditionalMessage('');
      setConsent(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send invitation. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageMeta
        title="Invite Pastor — JUGNOO A RAY OF HOPE"
        description="Invite Pastor Mushtaq Afzal Bhatti for Bible preaching, worship services, prayer meetings, church programs, and special Christian events."
        canonicalPath="/invite-pastor/"
      />

      <PageHeader
        kicker="Ministry Invitations"
        title="Invite Pastor Mushtaq Afzal Bhatti"
        subtitle="Churches, event organizers, fellowships, and individuals may submit an invitation request for private review."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Services Offered by Invitation */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="border border-[#DEDAD0] bg-white p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
                Available for Invitation
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5568]">
                Pastor Mushtaq Afzal Bhatti serves across different churches and locations based out
                of Lahore, Pakistan, and may be invited for:
              </p>
              <ul className="mt-4 divide-y divide-[#ECE9E0] border-y border-[#ECE9E0] text-sm text-[#142240]">
                {INVITATION_SERVICES.map((svc, idx) => (
                  <li key={svc} className="flex gap-3 py-2.5">
                    <span className="font-serif font-semibold tabular-nums text-[#8A6614]">
                      0{idx + 1}.
                    </span>
                    <span>{svc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-[#DEDAD0] bg-[#E8F2FF]/65 p-6">
              <h3 className="font-serif text-xl font-semibold text-[#091D50]">Please Note</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                Every invitation is stored privately and reviewed personally by Pastor Mushtaq Afzal
                Bhatti. Submitting this form does not automatically accept or confirm an event date.
                We do not guarantee fixed response times.
              </p>
            </div>
          </aside>

          {/* Invitation Form */}
          <div className="lg:col-span-8">
            <div className="border border-[#DEDAD0] bg-white p-6 sm:p-8">
              <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Invitation Form</h2>
              <p className="mt-1.5 text-sm text-[#4A5568]">
                Fields marked with <span className="text-red-700">*</span> are required.
              </p>

              {confirmation && (
                <div
                  role="status"
                  className="mt-6 flex gap-3 border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <p>{confirmation}</p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-6 border border-red-300 bg-red-50 p-4 text-sm text-red-900"
                >
                  {error}
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
                {/* Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="invite-website">Leave this blank</label>
                  <input
                    id="invite-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="invite-name"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Your Name <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="invite-name"
                      type="text"
                      required
                      maxLength={120}
                      value={requesterName}
                      onChange={(e) => setRequesterName(e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="invite-org"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Church / Organization{' '}
                      <span className="text-xs font-normal text-[#4A5568]">(optional)</span>
                    </label>
                    <input
                      id="invite-org"
                      type="text"
                      maxLength={160}
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="invite-phone"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Contact Number <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="invite-phone"
                      type="tel"
                      required
                      maxLength={60}
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="e.g. +92 300 0000000"
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="invite-email"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Email <span className="text-xs font-normal text-[#4A5568]">(optional)</span>
                    </label>
                    <input
                      id="invite-email"
                      type="email"
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="invite-city"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      City <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="invite-city"
                      type="text"
                      required
                      maxLength={120}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="invite-venue"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Venue / Location <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="invite-venue"
                      type="text"
                      required
                      maxLength={240}
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="invite-service"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Requested Service <span className="text-red-700">*</span>
                  </label>
                  <select
                    id="invite-service"
                    required
                    value={requestedService}
                    onChange={(e) => setRequestedService(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  >
                    {INVITATION_SERVICES.map((svc) => (
                      <option key={svc} value={svc}>
                        {svc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="invite-date"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Preferred Date <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="invite-date"
                      type="date"
                      required
                      min={todayIsoDate()}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="invite-time"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Preferred Time{' '}
                      <span className="text-xs font-normal text-[#4A5568]">(optional)</span>
                    </label>
                    <input
                      id="invite-time"
                      type="text"
                      maxLength={40}
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      placeholder="e.g. 6:00 PM"
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="invite-notes"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Additional Message{' '}
                    <span className="text-xs font-normal text-[#4A5568]">(optional)</span>
                  </label>
                  <textarea
                    id="invite-notes"
                    rows={4}
                    maxLength={4000}
                    value={additionalMessage}
                    onChange={(e) => setAdditionalMessage(e.target.value)}
                    placeholder="Share helpful details about the gathering, theme, or contact person..."
                    className="mt-1.5 block w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div className="flex items-start gap-2.5">
                  <input
                    id="invite-consent"
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#091D50]"
                  />
                  <label
                    htmlFor="invite-consent"
                    className="text-xs leading-relaxed text-[#334155]"
                  >
                    I consent to these details being saved privately for Pastor Mushtaq Afzal Bhatti
                    to review according to the{' '}
                    <Link to="/privacy-policy/" className="underline hover:text-[#091D50]">
                      Privacy Policy
                    </Link>
                    , and I understand invitations are subject to review and availability.
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center bg-[#091D50] px-6 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? 'Submitting Invitation...' : 'Submit Invitation Request'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
