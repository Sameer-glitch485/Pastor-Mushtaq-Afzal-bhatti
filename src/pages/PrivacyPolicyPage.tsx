import { PageHeader } from '../components/PageHeader.tsx';
import { PageMeta } from '../components/PageMeta.tsx';
import { useSite } from '../context/SiteContext.tsx';

export function PrivacyPolicyPage() {
  const { settings } = useSite();

  return (
    <>
      <PageMeta
        title="Privacy Policy — JUGNOO A RAY OF HOPE"
        description="Privacy Policy explaining how JUGNOO A RAY OF HOPE collects, protects, and deletes private prayer requests, pastor invitations, and contact messages."
        canonicalPath="/privacy-policy/"
      />

      <PageHeader
        kicker="Trust & Confidentiality"
        title="Privacy Policy"
        subtitle={`How ${settings.brand_name} protects your private submissions and personal information.`}
      />

      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="space-y-8 border border-[#DEDAD0] bg-white p-7 text-sm leading-relaxed text-[#142240] sm:p-10 sm:text-base">
          <section>
            <h2 className="font-serif text-2xl font-semibold text-[#091D50]">1. Who We Are</h2>
            <p className="mt-3 text-[#334155]">
              <strong>{settings.brand_name}</strong> is an independent Christian ministry led by{' '}
              <strong>Pastor Mushtaq Afzal Bhatti</strong>, based in{' '}
              <strong>{settings.base_city}</strong>.
            </p>
          </section>

          <section className="border-t border-[#ECE9E0] pt-6">
            <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
              2. Information We Collect
            </h2>
            <p className="mt-3 text-[#334155]">
              We only collect the minimum information you voluntarily submit through our website
              forms:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[#334155]">
              <li>
                <strong>Private Prayer Requests:</strong> Optional name, optional phone or email,
                and your prayer request message.
              </li>
              <li>
                <strong>Pastor Invitations:</strong> Your name, optional church or organization,
                contact number, optional email, city, venue, requested service, preferred date and
                optional time, and any additional notes.
              </li>
              <li>
                <strong>Contact &amp; Community Service Inquiries:</strong> Your name, phone or
                email, optional city, subject, and message.
              </li>
              <li>
                <strong>Optional Push Notifications (when enabled):</strong> Browser push endpoint
                keys only if you explicitly choose to subscribe.
              </li>
            </ul>
          </section>

          <section className="border-t border-[#ECE9E0] pt-6">
            <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
              3. Strictly Private Submissions
            </h2>
            <p className="mt-3 text-[#334155]">
              Prayer requests, pastor invitations, contact messages, and community service inquiries
              are stored privately. They are never published on public pages, never shown in public
              URLs or search engine results, and never exposed through public APIs. Only the
              authenticated ministry administrator may view and manage them.
            </p>
            <p className="mt-3 text-[#334155]">
              We do not forward private requests to unverified email addresses, and we never sell,
              rent, or trade your personal information.
            </p>
          </section>

          <section className="border-t border-[#ECE9E0] pt-6">
            <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
              4. Embedded Third-Party Media
            </h2>
            <p className="mt-3 text-[#334155]">
              When a published ministry message includes a YouTube video, we embed it using
              YouTube’s privacy-enhanced domain (<code>youtube-nocookie.com</code>) without
              autoplay. Playing an embedded video may involve standard YouTube/Google handling under
              their own policies.
            </p>
          </section>

          <section className="border-t border-[#ECE9E0] pt-6">
            <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
              5. Security &amp; Retention
            </h2>
            <p className="mt-3 text-[#334155]">
              We protect submissions using server-side validation, spam protection, rate limiting,
              and password-protected single-administrator access. We keep submitted messages only as
              long as needed for prayer, pastoral follow-up, or event coordination, after which the
              administrator may delete them permanently.
            </p>
          </section>

          <section className="border-t border-[#ECE9E0] pt-6">
            <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
              6. Response Times &amp; Deletion Requests
            </h2>
            <p className="mt-3 text-[#334155]">
              We do not promise guaranteed response times to messages, invitations, or inquiries. If
              you would like a previously submitted message or prayer request deleted, please reach
              out using our confirmed phone numbers on the Contact page or submit a private deletion
              request.
            </p>
          </section>
        </div>
      </article>
    </>
  );
}
