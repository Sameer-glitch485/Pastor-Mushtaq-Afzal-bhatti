import { Link } from 'react-router-dom';

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
}

export function EmptyState({ title, description, actionLabel, actionTo }: EmptyStateProps) {
  return (
    <div className="border border-[#DEDAD0] bg-white px-6 py-12 text-center sm:px-10 sm:py-14">
      <div className="mx-auto mb-4 h-px w-10 bg-[#D6A83D]" aria-hidden="true" />
      <p className="font-serif text-2xl font-semibold text-[#091D50]">{title}</p>
      {description && (
        <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-[#4A5568]">
          {description}
        </p>
      )}
      {actionLabel && actionTo && (
        <div className="mt-6">
          <Link
            to={actionTo}
            className="inline-flex min-h-[42px] items-center justify-center border border-[#091D50] px-5 py-2 text-sm font-medium text-[#091D50] transition-colors hover:bg-[#091D50] hover:text-[#F8F7F2] whitespace-nowrap"
          >
            {actionLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
