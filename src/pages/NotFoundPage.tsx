import { Link } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta.tsx';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <PageMeta
        title="Page Not Found — JUGNOO A RAY OF HOPE"
        description="The page you requested could not be found."
        canonicalPath="/"
        noIndex
      />
      <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">404</p>
      <h1 className="mt-3 font-serif text-4xl font-semibold text-[#091D50] sm:text-5xl">
        Page Not Found
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-[#4A5568] sm:text-base">
        The link may be outdated or typed incorrectly. Please return to the home page or browse our
        ministry pages from the navigation menu.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center justify-center bg-[#091D50] px-6 py-2.5 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
        >
          Return Home
        </Link>
        <Link
          to="/contact/"
          className="inline-flex min-h-[44px] items-center justify-center border border-[#091D50] px-6 py-2.5 text-sm font-medium text-[#091D50] hover:bg-[#E8F2FF]"
        >
          Contact Ministry
        </Link>
      </div>
    </section>
  );
}
