import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import {
  formatDisplayDate,
  formatEventState,
  getSafeLocalMediaUrl,
  getSafeYouTubeEmbedUrl,
  todayIsoDate,
} from '../../lib/format.ts';
import {
  EVENT_TYPES,
  MESSAGE_CATEGORIES,
  PHOTO_CATEGORIES,
  type DailyUpdate,
  type EventState,
  type EventType,
  type HelpServiceUpdate,
  type MessageCategory,
  type MinistryEvent,
  type PhotoItem,
  type PublishStatus,
  type VideoMessage,
} from '../../shared/types.ts';
import { HelpInquiriesSubPanel } from './AdminInboxPanels.tsx';
import { ImageUploadField } from './ImageUploadField.tsx';

interface RefreshProp {
  onMutated: () => void;
  persistentMedia?: boolean;
  startOpenNew?: boolean;
}

// ============================================================================
// 2. MESSAGES & VIDEOS PANEL
// ============================================================================
export function MessagesAdminPanel({
  onMutated,
  persistentMedia = false,
  startOpenNew = false,
}: RefreshProp) {
  const [items, setItems] = useState<VideoMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(startOpenNew);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [previewItem, setPreviewItem] = useState<VideoMessage | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [publishedDate, setPublishedDate] = useState(todayIsoDate());
  const [bibleReference, setBibleReference] = useState('');
  const [category, setCategory] = useState<MessageCategory>('Bible Message');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: VideoMessage[] }>('/api/admin/messages', { auth: true });
      setItems(res.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setPublishedDate(todayIsoDate());
    setBibleReference('');
    setCategory('Bible Message');
    setYoutubeUrl('');
    setThumbnailUrl('');
    setError(null);
  }

  function startEdit(item: VideoMessage) {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setPublishedDate(item.published_date);
    setBibleReference(item.bible_reference);
    setCategory(item.category);
    setYoutubeUrl(item.youtube_url);
    setThumbnailUrl(item.thumbnail_url);
    setShowForm(true);
    setError(null);
    setNotice(null);
  }

  async function save(status: PublishStatus) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        title,
        description,
        published_date: publishedDate,
        bible_reference: bibleReference,
        category,
        youtube_url: youtubeUrl,
        thumbnail_url: thumbnailUrl,
        status,
      };
      if (editingId) {
        await apiRequest(`/api/admin/messages/${editingId}`, {
          method: 'PUT',
          auth: true,
          body: payload,
        });
        setNotice(status === 'published' ? 'Message updated and published.' : 'Draft updated.');
      } else {
        await apiRequest('/api/admin/messages', { method: 'POST', auth: true, body: payload });
        setNotice(status === 'published' ? 'Message published publicly.' : 'Saved as draft.');
      }
      resetForm();
      setShowForm(false);
      await load();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save message.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: VideoMessage) {
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    await apiRequest(`/api/admin/messages/${item.id}/status`, {
      method: 'PATCH',
      auth: true,
      body: { status: next },
    });
    setNotice(next === 'published' ? 'Published.' : 'Unpublished (moved to drafts).');
    await load();
    onMutated();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/messages/${id}`, { method: 'DELETE', auth: true });
    setConfirmDeleteId(null);
    setNotice('Message deleted.');
    await load();
    onMutated();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Messages &amp; Videos</h2>
          <p className="mt-1 text-sm text-[#4A5568]">
            Publish Bible messages, sermons, worship, prayer, and YouTube videos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm && !editingId) {
              setShowForm(false);
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="inline-flex min-h-[44px] items-center gap-2 bg-[#091D50] px-4 py-2 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Video / Message</span>
        </button>
      </div>

      {notice && (
        <div role="status" className="border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="border border-red-300 bg-red-50 p-3 text-xs text-red-900">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void save('draft');
          }}
          className="space-y-4 border border-[#091D50]/30 bg-white p-5 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-[#ECE9E0] pb-3">
            <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
              {editingId ? 'Edit Message' : 'New Message / Video'}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              aria-label="Close form"
              className="p-1.5 text-[#4A5568] hover:text-[#091D50]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div>
            <label htmlFor="msg-title" className="block text-sm font-medium text-[#091D50]">
              Title <span className="text-red-700">*</span>
            </label>
            <input
              id="msg-title"
              type="text"
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="msg-cat" className="block text-sm font-medium text-[#091D50]">
                Category <span className="text-red-700">*</span>
              </label>
              <select
                id="msg-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MessageCategory)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              >
                {MESSAGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="msg-date" className="block text-sm font-medium text-[#091D50]">
                Publication Date <span className="text-red-700">*</span>
              </label>
              <input
                id="msg-date"
                type="date"
                required
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="msg-ref" className="block text-sm font-medium text-[#091D50]">
                Bible Reference <span className="text-xs font-normal text-[#64748B]">(optional)</span>
              </label>
              <input
                id="msg-ref"
                type="text"
                maxLength={120}
                value={bibleReference}
                onChange={(e) => setBibleReference(e.target.value)}
                placeholder="e.g. 1 Peter 4:10"
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="msg-yt" className="block text-sm font-medium text-[#091D50]">
              YouTube Video URL (Embedded){' '}
              <span className="text-xs font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="msg-yt"
              type="url"
              maxLength={500}
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
            />
            <p className="mt-1 text-xs text-[#64748B]">
              {persistentMedia
                ? 'YouTube embeds use privacy-enhanced playback (youtube-nocookie.com) without autoplay.'
                : 'Embedded via YouTube (recommended). Direct video file uploads are disabled because persistent object storage (such as Google Cloud Storage) is not configured in this environment.'}
            </p>
          </div>

          <ImageUploadField
            id="msg-thumb"
            label="Optional Real Thumbnail Image"
            value={thumbnailUrl}
            onChange={setThumbnailUrl}
            helperText="Upload only a real ministry photo/thumbnail (JPEG, PNG, WebP, max 5 MB)."
          />

          <div>
            <label htmlFor="msg-desc" className="block text-sm font-medium text-[#091D50]">
              Description / Notes
            </label>
            <textarea
              id="msg-desc"
              rows={5}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save('published')}
              className="min-h-[44px] bg-[#091D50] px-5 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Publish Now'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] border border-[#091D50] bg-white px-5 text-sm font-medium text-[#091D50] hover:bg-[#E8F2FF] disabled:opacity-60"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="min-h-[44px] border border-[#CFCAC0] px-4 text-sm text-[#4A5568]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#4A5568]">Loading messages...</p>
      ) : items.length === 0 ? (
        <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
          No messages created yet. Click “Add Video / Message” to draft or publish your first item.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 border border-[#DEDAD0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-xs text-[#4A5568]">
                  <span
                    className={`font-semibold uppercase tracking-wider ${
                      item.status === 'published' ? 'text-emerald-800' : 'text-[#8A6614]'
                    }`}
                  >
                    {item.status}
                  </span>
                  {' · '}
                  {item.category}
                  {' · '}
                  <span className="tabular-nums">{formatDisplayDate(item.published_date)}</span>
                  {' · '}
                  <span>
                    {item.video_source === 'youtube'
                      ? 'Embedded (YouTube)'
                      : item.video_source === 'upload'
                      ? 'Direct Upload'
                      : 'Text Only'}
                  </span>
                </p>
                <p className="mt-1 font-serif text-xl font-semibold text-[#091D50]">{item.title}</p>
                {item.bible_reference && (
                  <p className="text-xs text-[#64748B]">{item.bible_reference}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="inline-flex min-h-[38px] items-center gap-1 border border-[#DEDAD0] px-3 text-xs font-medium text-[#142240] hover:border-[#091D50]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="min-h-[38px] border border-[#DEDAD0] px-3 text-xs font-medium text-[#142240] hover:border-[#091D50]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void toggleStatus(item)}
                  className="min-h-[38px] border border-[#091D50] px-3 text-xs font-medium text-[#091D50] hover:bg-[#E8F2FF]"
                >
                  {item.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
                {confirmDeleteId === item.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="min-h-[38px] bg-red-700 px-3 text-xs font-medium text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[38px] border border-[#CFCAC0] px-2.5 text-xs"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex min-h-[38px] items-center border border-red-200 px-2.5 text-xs text-red-800 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview: ${previewItem.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto border border-[#DEDAD0] bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ECE9E0] pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8A6614]">
                Preview · {previewItem.status}
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="p-1 text-[#4A5568] hover:text-[#091D50]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="mt-4 font-serif text-3xl font-semibold text-[#091D50]">
              {previewItem.title}
            </h3>
            <p className="mt-1 text-xs text-[#4A5568]">
              {previewItem.category} · {formatDisplayDate(previewItem.published_date)}
              {previewItem.bible_reference ? ` · ${previewItem.bible_reference}` : ''}
            </p>
            {previewItem.youtube_id && getSafeYouTubeEmbedUrl(previewItem.youtube_id) && (
              <div className="mt-4 aspect-video w-full bg-[#091D50]">
                <iframe
                  src={getSafeYouTubeEmbedUrl(previewItem.youtube_id)!}
                  title={previewItem.title}
                  className="h-full w-full border-0"
                  allowFullScreen
                />
              </div>
            )}
            {previewItem.description && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#142240]">
                {previewItem.description}
              </p>
            )}
            {previewItem.status === 'published' && (
              <div className="mt-5 border-t border-[#ECE9E0] pt-3">
                <Link
                  to={`/messages/${previewItem.slug}/`}
                  className="text-xs font-medium text-[#091D50] underline"
                >
                  Open live public URL (/messages/{previewItem.slug}/)
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. PHOTOS PANEL
// ============================================================================
export function PhotosAdminPanel({ onMutated, startOpenNew = false }: RefreshProp) {
  const [items, setItems] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(startOpenNew);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [previewItem, setPreviewItem] = useState<PhotoItem | null>(null);

  const [imageUrl, setImageUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [photoDate, setPhotoDate] = useState(todayIsoDate());
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('Ministry');
  const [altText, setAltText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: PhotoItem[] }>('/api/admin/photos', { auth: true });
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setImageUrl('');
    setCaption('');
    setPhotoDate(todayIsoDate());
    setLocation('');
    setCategory('Ministry');
    setAltText('');
    setError(null);
  }

  function startEdit(p: PhotoItem) {
    setEditingId(p.id);
    setImageUrl(p.image_url);
    setCaption(p.caption);
    setPhotoDate(p.photo_date);
    setLocation(p.location);
    setCategory(p.category);
    setAltText(p.alt_text);
    setShowForm(true);
    setError(null);
  }

  async function save(status: PublishStatus) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const body = {
        image_url: imageUrl,
        caption,
        photo_date: photoDate,
        location,
        category,
        alt_text: altText,
        status,
      };
      if (editingId) {
        await apiRequest(`/api/admin/photos/${editingId}`, { method: 'PUT', auth: true, body });
        setNotice('Photo updated.');
      } else {
        await apiRequest('/api/admin/photos', { method: 'POST', auth: true, body });
        setNotice(status === 'published' ? 'Photo published to gallery.' : 'Photo saved as draft.');
      }
      resetForm();
      setShowForm(false);
      await load();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save photo.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: PhotoItem) {
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    await apiRequest(`/api/admin/photos/${item.id}/status`, {
      method: 'PATCH',
      auth: true,
      body: { status: next },
    });
    await load();
    onMutated();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/photos/${id}`, { method: 'DELETE', auth: true });
    setConfirmDeleteId(null);
    await load();
    onMutated();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Photo Gallery</h2>
          <p className="mt-1 text-sm text-[#4A5568]">
            Upload real ministry photographs directly from your phone or computer.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 bg-[#091D50] px-4 py-2 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Photo</span>
        </button>
      </div>

      {notice && (
        <div role="status" className="border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="border border-red-300 bg-red-50 p-3 text-xs text-red-900">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save('draft');
          }}
          className="space-y-4 border border-[#091D50]/30 bg-white p-5 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-[#ECE9E0] pb-3">
            <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
              {editingId ? 'Edit Photo' : 'Upload New Photo'}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              aria-label="Close form"
            >
              <X className="h-5 w-5 text-[#4A5568]" />
            </button>
          </div>

          <ImageUploadField
            id="photo-file"
            label="Ministry Photograph"
            value={imageUrl}
            onChange={setImageUrl}
            required
          />

          <div>
            <label htmlFor="photo-alt" className="block text-sm font-medium text-[#091D50]">
              Alt Text (Accessibility Description) <span className="text-red-700">*</span>
            </label>
            <input
              id="photo-alt"
              type="text"
              required
              maxLength={240}
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Describe what is shown in the photograph"
              className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="photo-caption" className="block text-sm font-medium text-[#091D50]">
              Caption <span className="text-xs font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="photo-caption"
              type="text"
              maxLength={300}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="photo-date" className="block text-sm font-medium text-[#091D50]">
                Date <span className="text-red-700">*</span>
              </label>
              <input
                id="photo-date"
                type="date"
                required
                value={photoDate}
                onChange={(e) => setPhotoDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="photo-cat" className="block text-sm font-medium text-[#091D50]">
                Category
              </label>
              <select
                id="photo-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              >
                {PHOTO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="photo-loc" className="block text-sm font-medium text-[#091D50]">
                Location <span className="text-xs font-normal text-[#64748B]">(optional)</span>
              </label>
              <input
                id="photo-loc"
                type="text"
                maxLength={160}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Lahore"
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save('published')}
              className="min-h-[44px] bg-[#091D50] px-5 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70] disabled:opacity-60"
            >
              Publish Photo
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] border border-[#091D50] bg-white px-5 text-sm font-medium text-[#091D50] hover:bg-[#E8F2FF]"
            >
              Save Draft
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#4A5568]">Loading photos...</p>
      ) : items.length === 0 ? (
        <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
          No photographs uploaded yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => {
            const src = getSafeLocalMediaUrl(p.image_url);
            return (
              <div key={p.id} className="border border-[#DEDAD0] bg-white p-3">
                {src && (
                  <button
                    type="button"
                    onClick={() => setPreviewItem(p)}
                    className="block aspect-[4/3] w-full overflow-hidden bg-[#ECE9E0]"
                  >
                    <img
                      src={src}
                      alt={p.alt_text}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                )}
                <p className="mt-2.5 text-xs text-[#4A5568]">
                  <span
                    className={`font-semibold uppercase ${
                      p.status === 'published' ? 'text-emerald-800' : 'text-[#8A6614]'
                    }`}
                  >
                    {p.status}
                  </span>
                  {' · '}
                  {p.category} · {formatDisplayDate(p.photo_date)}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-[#142240]">
                  {p.caption || p.alt_text}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#ECE9E0] pt-2.5">
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="min-h-[34px] border border-[#DEDAD0] px-2.5 text-xs"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleStatus(p)}
                    className="min-h-[34px] border border-[#091D50] px-2.5 text-xs text-[#091D50]"
                  >
                    {p.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  {confirmDeleteId === p.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDelete(p.id)}
                        className="min-h-[34px] bg-red-700 px-2.5 text-xs text-white"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] border px-2 text-xs"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(p.id)}
                      className="min-h-[34px] border border-red-200 px-2 text-xs text-red-800"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewItem && getSafeLocalMediaUrl(previewItem.image_url) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div className="max-w-2xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <img
              src={getSafeLocalMediaUrl(previewItem.image_url)!}
              alt={previewItem.alt_text}
              className="max-h-[65vh] w-full object-contain"
            />
            <p className="mt-3 text-xs text-[#4A5568]">
              {previewItem.status.toUpperCase()} · {previewItem.category} ·{' '}
              {formatDisplayDate(previewItem.photo_date)}
              {previewItem.location ? ` · ${previewItem.location}` : ''}
            </p>
            {previewItem.caption && (
              <p className="mt-1 text-sm text-[#142240]">{previewItem.caption}</p>
            )}
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="mt-4 min-h-[38px] bg-[#091D50] px-4 text-xs font-medium text-white"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. DAILY UPDATES PANEL
// ============================================================================
export function UpdatesAdminPanel({ onMutated, startOpenNew = false }: RefreshProp) {
  const [items, setItems] = useState<DailyUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(startOpenNew);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [previewItem, setPreviewItem] = useState<DailyUpdate | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [updateDate, setUpdateDate] = useState(todayIsoDate());
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoAlt, setPhotoAlt] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: DailyUpdate[] }>('/api/admin/updates', { auth: true });
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setContent('');
    setUpdateDate(todayIsoDate());
    setPhotoUrl('');
    setPhotoAlt('');
    setError(null);
  }

  function startEdit(u: DailyUpdate) {
    setEditingId(u.id);
    setTitle(u.title);
    setContent(u.content);
    setUpdateDate(u.update_date);
    setPhotoUrl(u.photo_url);
    setPhotoAlt(u.photo_alt);
    setShowForm(true);
  }

  async function save(status: PublishStatus) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const body = {
        title,
        content,
        update_date: updateDate,
        photo_url: photoUrl,
        photo_alt: photoAlt,
        status,
      };
      if (editingId) {
        await apiRequest(`/api/admin/updates/${editingId}`, { method: 'PUT', auth: true, body });
        setNotice('Update saved.');
      } else {
        await apiRequest('/api/admin/updates', { method: 'POST', auth: true, body });
        setNotice(status === 'published' ? 'Daily update published.' : 'Draft saved.');
      }
      resetForm();
      setShowForm(false);
      await load();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save update.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: DailyUpdate) {
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    await apiRequest(`/api/admin/updates/${item.id}/status`, {
      method: 'PATCH',
      auth: true,
      body: { status: next },
    });
    await load();
    onMutated();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/updates/${id}`, { method: 'DELETE', auth: true });
    setConfirmDeleteId(null);
    await load();
    onMutated();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Daily Updates</h2>
          <p className="mt-1 text-sm text-[#4A5568]">
            Share real daily ministry news and reflections. Each update gets its own detail page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 bg-[#091D50] px-4 py-2 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Daily Update</span>
        </button>
      </div>

      {notice && (
        <div role="status" className="border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="border border-red-300 bg-red-50 p-3 text-xs text-red-900">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save('draft');
          }}
          className="space-y-4 border border-[#091D50]/30 bg-white p-5 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-[#ECE9E0] pb-3">
            <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
              {editingId ? 'Edit Daily Update' : 'Publish Daily Update'}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              aria-label="Close form"
            >
              <X className="h-5 w-5 text-[#4A5568]" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="upd-title" className="block text-sm font-medium text-[#091D50]">
                Title <span className="text-red-700">*</span>
              </label>
              <input
                id="upd-title"
                type="text"
                required
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="upd-date" className="block text-sm font-medium text-[#091D50]">
                Date <span className="text-red-700">*</span>
              </label>
              <input
                id="upd-date"
                type="date"
                required
                value={updateDate}
                onChange={(e) => setUpdateDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="upd-content" className="block text-sm font-medium text-[#091D50]">
              Content <span className="text-red-700">*</span>
            </label>
            <textarea
              id="upd-content"
              rows={6}
              required
              maxLength={10000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="mt-1 w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm"
            />
          </div>

          <ImageUploadField
            id="upd-photo"
            label="Optional Uploaded Photo"
            value={photoUrl}
            onChange={setPhotoUrl}
          />

          {photoUrl && (
            <div>
              <label htmlFor="upd-alt" className="block text-sm font-medium text-[#091D50]">
                Photo Alt Text
              </label>
              <input
                id="upd-alt"
                type="text"
                maxLength={240}
                value={photoAlt}
                onChange={(e) => setPhotoAlt(e.target.value)}
                placeholder="Briefly describe the photo"
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save('published')}
              className="min-h-[44px] bg-[#091D50] px-5 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
            >
              Publish Update
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] border border-[#091D50] bg-white px-5 text-sm font-medium text-[#091D50]"
            >
              Save Draft
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#4A5568]">Loading...</p>
      ) : items.length === 0 ? (
        <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
          No daily updates created yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 border border-[#DEDAD0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-xs text-[#4A5568]">
                  <span
                    className={`font-semibold uppercase ${
                      item.status === 'published' ? 'text-emerald-800' : 'text-[#8A6614]'
                    }`}
                  >
                    {item.status}
                  </span>
                  {' · '}
                  <span className="tabular-nums">{formatDisplayDate(item.update_date)}</span>
                </p>
                <p className="mt-1 font-serif text-xl font-semibold text-[#091D50]">{item.title}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="inline-flex min-h-[38px] items-center gap-1 border border-[#DEDAD0] px-3 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="min-h-[38px] border border-[#DEDAD0] px-3 text-xs"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void toggleStatus(item)}
                  className="min-h-[38px] border border-[#091D50] px-3 text-xs text-[#091D50]"
                >
                  {item.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
                {confirmDeleteId === item.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="min-h-[38px] bg-red-700 px-3 text-xs text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[38px] border px-2 text-xs"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="min-h-[38px] border border-red-200 px-2.5 text-xs text-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs font-semibold uppercase text-[#8A6614]">
              Preview · {previewItem.status} · {formatDisplayDate(previewItem.update_date)}
            </p>
            <h3 className="mt-2 font-serif text-3xl font-semibold text-[#091D50]">
              {previewItem.title}
            </h3>
            {getSafeLocalMediaUrl(previewItem.photo_url) && (
              <img
                src={getSafeLocalMediaUrl(previewItem.photo_url)!}
                alt={previewItem.photo_alt || previewItem.title}
                className="mt-4 max-h-64 w-full object-contain bg-[#F8F7F2]"
              />
            )}
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#142240]">
              {previewItem.content}
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-[#ECE9E0] pt-3">
              {previewItem.status === 'published' ? (
                <Link
                  to={`/updates/${previewItem.slug}/`}
                  className="text-xs font-medium text-[#091D50] underline"
                >
                  Open live URL (/updates/{previewItem.slug}/)
                </Link>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="min-h-[38px] bg-[#091D50] px-4 text-xs text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. EVENTS PANEL
// ============================================================================
export function EventsAdminPanel({ onMutated, startOpenNew = false }: RefreshProp) {
  const [items, setItems] = useState<MinistryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(startOpenNew);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(todayIsoDate());
  const [eventTime, setEventTime] = useState('');
  const [location, setLocation] = useState('');
  const [hostOrganizer, setHostOrganizer] = useState('');
  const [eventType, setEventType] = useState<EventType>('Bible Preaching');
  const [eventState, setEventState] = useState<EventState>('upcoming');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: MinistryEvent[] }>('/api/admin/events', { auth: true });
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setEventDate(todayIsoDate());
    setEventTime('');
    setLocation('');
    setHostOrganizer('');
    setEventType('Bible Preaching');
    setEventState('upcoming');
    setError(null);
  }

  function startEdit(ev: MinistryEvent) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDescription(ev.description);
    setEventDate(ev.event_date);
    setEventTime(ev.event_time);
    setLocation(ev.location);
    setHostOrganizer(ev.host_organizer);
    setEventType(ev.event_type);
    setEventState(ev.event_state);
    setShowForm(true);
  }

  async function save(status: PublishStatus) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const body = {
        title,
        description,
        event_date: eventDate,
        event_time: eventTime,
        location,
        host_organizer: hostOrganizer,
        event_type: eventType,
        event_state: eventState,
        status,
      };
      if (editingId) {
        await apiRequest(`/api/admin/events/${editingId}`, { method: 'PUT', auth: true, body });
        setNotice('Event updated.');
      } else {
        await apiRequest('/api/admin/events', { method: 'POST', auth: true, body });
        setNotice(status === 'published' ? 'Event published.' : 'Event saved as draft.');
      }
      resetForm();
      setShowForm(false);
      await load();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: MinistryEvent) {
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    await apiRequest(`/api/admin/events/${item.id}/status`, {
      method: 'PATCH',
      auth: true,
      body: { status: next },
    });
    await load();
    onMutated();
  }

  async function handleDelete(id: number) {
    await apiRequest(`/api/admin/events/${id}`, { method: 'DELETE', auth: true });
    setConfirmDeleteId(null);
    await load();
    onMutated();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Events</h2>
          <p className="mt-1 text-sm text-[#4A5568]">
            Manage confirmed upcoming, completed, and cancelled church visits and gatherings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 bg-[#091D50] px-4 py-2 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Event</span>
        </button>
      </div>

      {notice && (
        <div role="status" className="border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="border border-red-300 bg-red-50 p-3 text-xs text-red-900">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save('draft');
          }}
          className="space-y-4 border border-[#091D50]/30 bg-white p-5 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-[#ECE9E0] pb-3">
            <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
              {editingId ? 'Edit Event' : 'Add Confirmed Event'}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              aria-label="Close form"
            >
              <X className="h-5 w-5 text-[#4A5568]" />
            </button>
          </div>

          <div>
            <label htmlFor="ev-title" className="block text-sm font-medium text-[#091D50]">
              Event Title <span className="text-red-700">*</span>
            </label>
            <input
              id="ev-title"
              type="text"
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="ev-date" className="block text-sm font-medium text-[#091D50]">
                Date <span className="text-red-700">*</span>
              </label>
              <input
                id="ev-date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ev-time" className="block text-sm font-medium text-[#091D50]">
                Time <span className="text-xs font-normal text-[#64748B]">(optional)</span>
              </label>
              <input
                id="ev-time"
                type="text"
                maxLength={60}
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                placeholder="e.g. 6:30 PM"
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ev-type" className="block text-sm font-medium text-[#091D50]">
                Event Type
              </label>
              <select
                id="ev-type"
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-state" className="block text-sm font-medium text-[#091D50]">
                Schedule Status
              </label>
              <select
                id="ev-state"
                value={eventState}
                onChange={(e) => setEventState(e.target.value as EventState)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              >
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-loc" className="block text-sm font-medium text-[#091D50]">
                City / Location <span className="text-red-700">*</span>
              </label>
              <input
                id="ev-loc"
                type="text"
                required
                maxLength={200}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ev-host" className="block text-sm font-medium text-[#091D50]">
                Host Church / Organizer{' '}
                <span className="text-xs font-normal text-[#64748B]">(optional)</span>
              </label>
              <input
                id="ev-host"
                type="text"
                maxLength={180}
                value={hostOrganizer}
                onChange={(e) => setHostOrganizer(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-sm font-medium text-[#091D50]">
              Description
            </label>
            <textarea
              id="ev-desc"
              rows={4}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save('published')}
              className="min-h-[44px] bg-[#091D50] px-5 text-sm font-medium text-[#F8F7F2]"
            >
              Publish Event
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] border border-[#091D50] bg-white px-5 text-sm font-medium text-[#091D50]"
            >
              Save Draft
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#4A5568]">Loading...</p>
      ) : items.length === 0 ? (
        <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
          No events created yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col gap-3 border border-[#DEDAD0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-xs text-[#4A5568]">
                  <span
                    className={`font-semibold uppercase ${
                      ev.status === 'published' ? 'text-emerald-800' : 'text-[#8A6614]'
                    }`}
                  >
                    {ev.status}
                  </span>
                  {' · '}
                  <span className="font-medium text-[#091D50]">
                    {formatEventState(ev.event_state)}
                  </span>
                  {' · '}
                  {ev.event_type} · {formatDisplayDate(ev.event_date)}
                  {ev.event_time ? ` ${ev.event_time}` : ''}
                </p>
                <p className="mt-1 font-serif text-xl font-semibold text-[#091D50]">{ev.title}</p>
                <p className="text-xs text-[#64748B]">
                  {ev.location}
                  {ev.host_organizer ? ` · Host: ${ev.host_organizer}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(ev)}
                  className="min-h-[38px] border border-[#DEDAD0] px-3 text-xs"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void toggleStatus(ev)}
                  className="min-h-[38px] border border-[#091D50] px-3 text-xs text-[#091D50]"
                >
                  {ev.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
                {confirmDeleteId === ev.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDelete(ev.id)}
                      className="min-h-[38px] bg-red-700 px-3 text-xs text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[38px] border px-2 text-xs"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(ev.id)}
                    className="min-h-[38px] border border-red-200 px-2.5 text-xs text-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 9. HELP & COMMUNITY SERVICE UPDATES (+ Private Help Inquiries tab)
// ============================================================================
export function HelpAdminPanel({ onMutated }: RefreshProp) {
  const [tab, setTab] = useState<'updates' | 'inquiries'>('updates');
  const [items, setItems] = useState<HelpServiceUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [activityDate, setActivityDate] = useState(todayIsoDate());
  const [location, setLocation] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoAlt, setPhotoAlt] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: HelpServiceUpdate[] }>('/api/admin/help-updates', {
        auth: true,
      });
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setContent('');
    setActivityDate(todayIsoDate());
    setLocation('');
    setPhotoUrl('');
    setPhotoAlt('');
    setError(null);
  }

  async function save(status: PublishStatus) {
    setSaving(true);
    setError(null);
    try {
      const body = {
        title,
        content,
        activity_date: activityDate,
        location,
        photo_url: photoUrl,
        photo_alt: photoAlt,
        status,
      };
      if (editingId) {
        await apiRequest(`/api/admin/help-updates/${editingId}`, {
          method: 'PUT',
          auth: true,
          body,
        });
      } else {
        await apiRequest('/api/admin/help-updates', { method: 'POST', auth: true, body });
      }
      resetForm();
      setShowForm(false);
      await load();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service update.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
            Help &amp; Community Service
          </h2>
          <p className="mt-1 text-sm text-[#4A5568]">
            Publish verified service updates or review private help inquiries.
          </p>
        </div>
        {tab === 'updates' && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 bg-[#091D50] px-4 py-2 text-sm font-medium text-[#F8F7F2]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Service Update</span>
          </button>
        )}
      </div>

      <div className="flex gap-1.5 border-b border-[#DEDAD0] pb-4">
        <button
          type="button"
          onClick={() => setTab('updates')}
          className={`min-h-[40px] px-4 text-xs font-medium ${
            tab === 'updates'
              ? 'bg-[#091D50] text-[#F8F7F2]'
              : 'border border-[#DEDAD0] bg-white text-[#142240]'
          }`}
        >
          Verified Service Updates ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('inquiries')}
          className={`min-h-[40px] px-4 text-xs font-medium ${
            tab === 'inquiries'
              ? 'bg-[#091D50] text-[#F8F7F2]'
              : 'border border-[#DEDAD0] bg-white text-[#142240]'
          }`}
        >
          Private Help Inquiries
        </button>
      </div>

      {tab === 'inquiries' ? (
        <HelpInquiriesSubPanel onMutated={onMutated} />
      ) : (
        <>
          {error && (
            <div role="alert" className="border border-red-300 bg-red-50 p-3 text-xs text-red-900">
              {error}
            </div>
          )}

          {showForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void save('draft');
              }}
              className="space-y-4 border border-[#091D50]/30 bg-white p-5 sm:p-7"
            >
              <div className="flex items-center justify-between border-b border-[#ECE9E0] pb-3">
                <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
                  {editingId ? 'Edit Service Update' : 'New Verified Service Update'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                >
                  <X className="h-5 w-5 text-[#4A5568]" />
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="hu-title" className="block text-sm font-medium text-[#091D50]">
                    Title <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="hu-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="hu-date" className="block text-sm font-medium text-[#091D50]">
                    Date <span className="text-red-700">*</span>
                  </label>
                  <input
                    id="hu-date"
                    type="date"
                    required
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="hu-loc" className="block text-sm font-medium text-[#091D50]">
                  Location (optional)
                </label>
                <input
                  id="hu-loc"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="hu-content" className="block text-sm font-medium text-[#091D50]">
                  Verified Activity Description <span className="text-red-700">*</span>
                </label>
                <textarea
                  id="hu-content"
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="mt-1 w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 py-2 text-sm"
                />
              </div>
              <ImageUploadField
                id="hu-photo"
                label="Optional Real Photo"
                value={photoUrl}
                onChange={setPhotoUrl}
              />
              {photoUrl && (
                <input
                  type="text"
                  value={photoAlt}
                  onChange={(e) => setPhotoAlt(e.target.value)}
                  placeholder="Photo alt text"
                  className="min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
                />
              )}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void save('published')}
                  className="min-h-[44px] bg-[#091D50] px-5 text-sm font-medium text-[#F8F7F2]"
                >
                  Publish
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] border border-[#091D50] px-5 text-sm font-medium text-[#091D50]"
                >
                  Save Draft
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <p className="text-sm text-[#4A5568]">Loading...</p>
          ) : items.length === 0 ? (
            <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
              No community service updates published yet.
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 border border-[#DEDAD0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs text-[#4A5568]">
                      <span
                        className={`font-semibold uppercase ${
                          u.status === 'published' ? 'text-emerald-800' : 'text-[#8A6614]'
                        }`}
                      >
                        {u.status}
                      </span>
                      {' · '}
                      {formatDisplayDate(u.activity_date)}
                      {u.location ? ` · ${u.location}` : ''}
                    </p>
                    <p className="mt-1 font-serif text-xl font-semibold text-[#091D50]">
                      {u.title}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(u.id);
                        setTitle(u.title);
                        setContent(u.content);
                        setActivityDate(u.activity_date);
                        setLocation(u.location);
                        setPhotoUrl(u.photo_url);
                        setPhotoAlt(u.photo_alt);
                        setShowForm(true);
                      }}
                      className="min-h-[38px] border border-[#DEDAD0] px-3 text-xs"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/help-updates/${u.id}/status`, {
                          method: 'PATCH',
                          auth: true,
                          body: { status: u.status === 'published' ? 'draft' : 'published' },
                        });
                        await load();
                        onMutated();
                      }}
                      className="min-h-[38px] border border-[#091D50] px-3 text-xs text-[#091D50]"
                    >
                      {u.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    {confirmDeleteId === u.id ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/help-updates/${u.id}`, {
                              method: 'DELETE',
                              auth: true,
                            });
                            setConfirmDeleteId(null);
                            await load();
                            onMutated();
                          }}
                          className="min-h-[38px] bg-red-700 px-3 text-xs text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] border px-2 text-xs"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(u.id)}
                        className="min-h-[38px] border border-red-200 px-2.5 text-xs text-red-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
