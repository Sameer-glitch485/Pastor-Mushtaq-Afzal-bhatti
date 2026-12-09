import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { useSite } from '../context/SiteContext.tsx';
import { apiRequest } from '../lib/api.ts';

export function ContactPage() {
  const { settings } = useSite();

  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [subject, setSubject] = useState('');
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
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/public/contact', {
        method: 'POST',
        body: {
          name,
          contact_info: contactInfo,
          subject,
          message,
          consent,
          website_url: websiteUrl,
        },
      });
      setConfirmation(res.message);
      setName('');
      setContactInfo('');
      setSubject('');
      setMessage('');
      setConsent(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageMeta
        title="Contact — JUGNOO A RAY OF HOPE | Lahore, Pakistan"
        description="Contact JUGNOO A RAY OF HOPE and Pastor Mushtaq Afzal Bhatti in Lahore, Pakistan via confirmed phone numbers or private contact form."
        canonicalPath="/contact/"
      />

      <PageHeader
        kicker="Get in Touch"
        title="Contact"
        subtitle={`Reach Pastor Mushtaq Afzal Bhatti and ${settings.brand_name} in ${settings.base_city}.`}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Verified Contact Details */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="border border-[#DEDAD0] bg-white p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
                Confirmed Contact Information
              </h2>

              <dl className="mt-6 divide-y divide-[#ECE9E0] text-sm">
                <div className="flex gap-3.5 py-4">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8A6614]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-[#4A5568]">Base City</dt>
                    <dd className="mt-0.5 font-medium text-[#091D50]">{settings.base_city}</dd>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A5568]">
                      Independent visiting ministry serving across different churches and locations.
                      No permanent church street address is operated at this time.
                    </p>
                  </div>
                </div>

                {settings.phones.length > 0 && (
                  <div className="flex gap-3.5 py-4">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#8A6614]" aria-hidden="true" />
                    <div className="flex-1">
                      <dt className="text-xs font-medium text-[#4A5568]">Phone</dt>
                      <dd className="mt-2 space-y-3">
                        {settings.phones.map((phone) => (
                          <div key={phone.id} className="space-y-1.5">
                            <a
                              href={`tel:${phone.tel}`}
                              className="block text-base font-semibold tabular-nums text-[#091D50] hover:text-[#8A6614]"
                            >
                              {phone.display}
                            </a>
                            {phone.whatsapp_enabled && phone.whatsapp_number && (
                              <a
                                href={`https://wa.me/${phone.whatsapp_number}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[38px] items-center gap-2 border border-[#091D50] px-3 py-1.5 text-xs font-medium text-[#091D50] transition-colors hover:bg-[#091D50] hover:text-[#F8F7F2]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Message on WhatsApp</span>
                              </a>
                            )}
                          </div>
                        ))}
                      </dd>
                    </div>
                  </div>
                )}

                {/* Email is ONLY shown when administrator enters, verifies, and enables it */}
                {settings.verified_email && (
                  <div className="flex gap-3.5 py-4">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#8A6614]" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-[#4A5568]">Email</dt>
                      <dd className="mt-0.5">
                        <a
                          href={`mailto:${settings.verified_email}`}
                          className="break-all font-medium text-[#091D50] hover:text-[#8A6614]"
                        >
                          {settings.verified_email}
                        </a>
                      </dd>
                    </div>
                  </div>
                )}
              </dl>
            </div>

            <div className="border border-[#DEDAD0] bg-[#E8F2FF]/65 p-6 text-sm text-[#334155]">
              <p className="font-medium text-[#091D50]">Looking for something specific?</p>
              <div className="mt-3 flex flex-col gap-2">
                <Link
                  to="/prayer-request/"
                  className="text-[#091D50] underline decoration-[#D6A83D] underline-offset-4 hover:text-[#8A6614]"
                >
                  Send a confidential Prayer Request →
                </Link>
                <Link
                  to="/invite-pastor/"
                  className="text-[#091D50] underline decoration-[#D6A83D] underline-offset-4 hover:text-[#8A6614]"
                >
                  Submit a Pastor Invitation →
                </Link>
              </div>
            </div>
          </aside>

          {/* Private Contact Form */}
          <div className="lg:col-span-7">
            <div className="border border-[#DEDAD0] bg-white p-6 sm:p-8">
              <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Send a Message</h2>
              <p className="mt-2 text-sm text-[#4A5568]">
                Messages sent through this form are stored privately for Pastor Mushtaq Afzal Bhatti
                and are not displayed publicly.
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
                  <label htmlFor="contact-website">Leave this blank</label>
                  <input
                    id="contact-website"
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
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Your Name <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="contact-name"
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
                      htmlFor="contact-info"
                      className="block text-sm font-medium text-[#091D50]"
                    >
                      Phone or Email <span className="text-red-700">*</span>
                    </label>
                    <input
                      id="contact-info"
                      type="text"
                      required
                      maxLength={160}
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
                      placeholder="How we can reach you"
                      className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Subject <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    maxLength={160}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Message <span className="text-red-700">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    minLength={5}
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1.5 block w-full border border-[#CFCAC0] bg-[#F8F7F2]/50 px-3.5 py-2.5 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div className="flex items-start gap-2.5">
                  <input
                    id="contact-consent"
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#091D50]"
                  />
                  <label
                    htmlFor="contact-consent"
                    className="text-xs leading-relaxed text-[#334155]"
                  >
                    I consent to my message being stored privately for review by Pastor Mushtaq
                    Afzal Bhatti as described in the{' '}
                    <Link to="/privacy-policy/" className="underline hover:text-[#091D50]">
                      Privacy Policy
                    </Link>
                    .
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center bg-[#091D50] px-6 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? 'Sending Message...' : 'Send Private Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
