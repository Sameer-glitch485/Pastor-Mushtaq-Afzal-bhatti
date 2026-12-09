import { useRef, useState, type ChangeEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { uploadAdminImage } from '../../lib/api.ts';
import { getSafeLocalMediaUrl } from '../../lib/format.ts';

interface ImageUploadFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
  required?: boolean;
}

export function ImageUploadField({
  id,
  label,
  value,
  onChange,
  helperText,
  required = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageNote, setStorageNote] = useState<string | null>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStorageNote(null);

    if (file.size > 5 * 1024 * 1024) {
      setError('Image is larger than 5 MB. Please choose a smaller JPEG, PNG, or WebP file.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const result = await uploadAdminImage(file);
      onChange(result.url);
      if (!result.persistent) {
        setStorageNote(
          'Uploaded to local server storage. For production Cloud Run deployments, connect persistent object storage (such as Google Cloud Storage) so files persist across container restarts.'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const safePreview = getSafeLocalMediaUrl(value);

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[#091D50]">
        {label} {required && <span className="text-red-700">*</span>}
      </label>

      <div className="mt-1.5 flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => void handleFile(e)}
          className="sr-only"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 border border-[#091D50] bg-white px-4 py-2 text-sm font-medium text-[#091D50] transition-colors hover:bg-[#E8F2FF] disabled:opacity-60"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{uploading ? 'Uploading...' : safePreview ? 'Replace Image' : 'Choose Image'}</span>
        </button>

        {safePreview && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setStorageNote(null);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 border border-red-300 bg-white px-3.5 py-2 text-xs font-medium text-red-800 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        )}
      </div>

      <p className="mt-1.5 text-xs text-[#64748B]">
        {helperText || 'Accepted: JPEG, PNG, or WebP (max 5 MB). Verified server-side.'}
      </p>

      {error && (
        <p role="alert" className="mt-2 border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
          {error}
        </p>
      )}

      {storageNote && (
        <p className="mt-2 border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {storageNote}
        </p>
      )}

      {safePreview && (
        <div className="mt-3 max-w-xs border border-[#DEDAD0] bg-[#F8F7F2] p-2">
          <img
            src={safePreview}
            alt="Uploaded preview"
            referrerPolicy="no-referrer"
            className="max-h-44 w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}
