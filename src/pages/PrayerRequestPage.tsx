import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { apiRequest } from '../lib/api.ts';

export function PrayerRequestPage() {
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [message, setMessage] = useState('');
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
      const res = await apiRequest<{ ok: boolean; message: string }>(
        '/api/public/prayer-requests',
        {
          method: 'POST',
          body: {
            name,
            contact_info: contactInfo,
            message,
            consent,
            website_url: websiteUrl,
          },
        }
      );
      setConfirmation(res.message);
      setName('');
      setContactInfo('');
      setMessage('');
      setConsent(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit prayer request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageMeta
        title="Private Prayer Request — JUGNOO A RAY OF HOPE"
        description="Submit a confidential prayer request directly to Pastor Mushtaq Afzal Bhatti. Prayer requests are kept strictly private and never posted publicly."
        canonicalPath="/prayer-request/"
      />

      <PageHeader
        kicker="Confidential Prayer Support"
        title="Private Prayer Request"
        subtitle="Share your prayer need in confidence. Every request is saved privately for Pastor Mushtaq Afzal Bhatti and is never shown publicly."
      />

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="border border-[#DEDAD0] bg-white p-6 sm:p-8">
              <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
                Write Your Prayer Request
              </h2>
              <p className="mt-2 text-sm text-[#4A5568]">
                Name and contact details are optional. You may share anonymously if you prefer.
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
                {/* Honeypot anti-spam field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="prayer-website">Leave this blank</label>
                  <input
                    id="prayer-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="prayer-name" className="block text-sm font-medium text-[#091D50]">
                    Name <span className="text-xs font-normal text-[#4A5568]">(optional)</span>
                  </label>
                  <input
                    id="prayer-name"
                    type="text"
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Leave blank to submit anonymously"
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prayer-contact"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Phone or Email{' '}
                    <span className="text-xs font-normal text-[#4A5568]">(optional)</span>
                  </label>
                  <input
                    id="prayer-contact"
                    type="text"
                    maxLength={160}
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="Only if you would like follow-up"
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prayer-message"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Prayer Request Message <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    id="prayer-message"
                    rows={6}
                    required
                    minLength={5}
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write what you would like us to pray about..."
                    className="mt-1.5 block w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                  <p className="mt-1 text-right text-xs tabular-nums text-[#64748B]">
                    {message.length} / 4000
                  </p>
                </div>

                <div className="flex items-start gap-2.5">
                  <input
                    id="prayer-consent"
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#091D50]"
                  />
                  <label
                    htmlFor="prayer-consent"
                    className="text-xs leading-relaxed text-[#334155]"
                  >
                    I consent to my prayer request being saved privately so Pastor Mushtaq Afzal
                    Bhatti can read and pray over it, in accordance with the{' '}
                    <Link to="/privacy-policy/" className="underline hover:text-[#091D50]">
                      Privacy Policy
                    </Link>
                    .
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center bg-[#091D50] px-6 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] disabled:opacity-60"
                >
                  {submitting ? 'Saving Privately...' : 'Submit Private Prayer Request'}
                </button>
              </form>
            </div>
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <div className="border border-[#DEDAD0] bg-[#E8F2FF]/65 p-6 sm:p-7">
              <div className="flex items-center gap-2.5 text-[#091D50]">
                <Lock className="h-4 w-4 shrink-0 text-[#8A6614]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold">Our Privacy Commitment</h2>
              </div>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#334155]">
                <li>
                  Prayer requests are stored strictly in the private database and are never shown on
                  any public page or search result.
                </li>
                <li>
                  Only the authenticated ministry administrator (Pastor Mushtaq Afzal Bhatti) can
                  view submitted prayer requests.
                </li>
                <li>
                  Requests are never emailed to unverified addresses and are never sold or shared
                  with third parties.
                </li>
                <li>
                  While every request is received with care, we cannot promise guaranteed reply
                  times.
                </li>
              </ul>
            </div>

            <div className="border border-[#DEDAD0] bg-white p-6">
              <h3 className="font-serif text-xl font-semibold text-[#091D50]">
                Prefer to Speak Directly?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5568]">
                Visit our{' '}
                <Link
                  to="/contact/"
                  className="font-medium text-[#091D50] underline decoration-[#D6A83D] underline-offset-4"
                >
                  Contact page
                </Link>{' '}
                to view confirmed ministry phone numbers for Lahore, Pakistan.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
