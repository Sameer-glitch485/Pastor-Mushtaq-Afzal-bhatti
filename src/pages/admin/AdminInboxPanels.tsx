import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import { formatDateTime, formatDisplayDate, formatWorkflowStatus } from '../../lib/format.ts';
import type {
  ContactMessage,
  HelpInquiry,
  InvitationStatus,
  PastorInvitation,
  PrayerRequest,
  RequestStatus,
} from '../../shared/types.ts';

interface RefreshProp {
  onMutated: () => void;
}

const REQUEST_STATUSES: RequestStatus[] = ['new', 'in_progress', 'completed'];
const INVITATION_STATUSES: InvitationStatus[] = [
  'new',
  'contacted',
  'accepted',
  'declined',
  'completed',
];

export function PrayerRequestsPanel({ onMutated }: RefreshProp) {
  const [items, setItems] = useState<PrayerRequest[]>([]);
  const [filter, setFilter] = useState<'all' | RequestStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ items: PrayerRequest[] }>('/api/admin/prayer-requests', {
        auth: true,
      });
      setItems(res.items || []);
      const drafts: Record<number, string> = {};
      for (const r of res.items || []) drafts[r.id] = r.admin_notes || '';
      setNotesDraft(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load prayer requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveRow(item: PrayerRequest, nextStatus?: RequestStatus) {
    setSavingId(item.id);
    setNotice(null);
    try {
      const res = await apiRequest<{ item: PrayerRequest }>(
        `/api/admin/prayer-requests/${item.id}`,
        {
          method: 'PATCH',
          auth: true,
          body: {
            workflow_status: nextStatus || item.workflow_status,
            admin_notes: notesDraft[item.id] ?? item.admin_notes,
          },
        }
      );
      setItems((prev) => prev.map((r) => (r.id === item.id ? res.item : r)));
      setNotice('Prayer request updated privately.');
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingId(null);
    }
  }

  async function deleteRow(id: number) {
    setSavingId(id);
    try {
      await apiRequest(`/api/admin/prayer-requests/${id}`, { method: 'DELETE', auth: true });
      setItems((prev) => prev.filter((r) => r.id !== id));
      setConfirmDeleteId(null);
      setNotice('Prayer request deleted permanently.');
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setSavingId(null);
    }
  }

  const visible = filter === 'all' ? items : items.filter((r) => r.workflow_status === filter);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
          Private Prayer Requests
        </h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Strictly confidential. Visible only to you while signed in.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', ...REQUEST_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium ${
              filter === s
                ? 'bg-[#091D50] text-[#F8F7F2]'
                : 'border border-[#DEDAD0] bg-white text-[#142240] hover:border-[#091D50]'
            }`}
          >
            {s === 'all' ? `All (${items.length})` : formatWorkflowStatus(s)}
          </button>
        ))}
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

      {loading ? (
        <p className="text-sm text-[#4A5568]">Loading...</p>
      ) : visible.length === 0 ? (
        <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
          No prayer requests in this view.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((req) => (
            <article key={req.id} className="border border-[#DEDAD0] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECE9E0] pb-3">
                <div>
                  <p className="font-semibold text-[#091D50]">
                    {req.name || 'Anonymous'}{' '}
                    <span className="font-normal text-xs text-[#4A5568]">
                      · #{req.id} · {formatDateTime(req.created_at)}
                    </span>
                  </p>
                  {req.contact_info && (
                    <p className="mt-0.5 text-xs text-[#334155]">Contact: {req.contact_info}</p>
                  )}
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A6614]">
                  {formatWorkflowStatus(req.workflow_status)}
                </span>
              </div>

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#142240]">
                {req.message}
              </p>

              <div className="mt-5 grid gap-3 border-t border-[#ECE9E0] pt-4 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <label
                    htmlFor={`pr-status-${req.id}`}
                    className="block text-xs font-medium text-[#4A5568]"
                  >
                    Status
                  </label>
                  <select
                    id={`pr-status-${req.id}`}
                    value={req.workflow_status}
                    disabled={savingId === req.id}
                    onChange={(e) => void saveRow(req, e.target.value as RequestStatus)}
                    className="mt-1 min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm text-[#142240]"
                  >
                    {REQUEST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {formatWorkflowStatus(st)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-8">
                  <label
                    htmlFor={`pr-note-${req.id}`}
                    className="block text-xs font-medium text-[#4A5568]"
                  >
                    Private Admin Notes
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id={`pr-note-${req.id}`}
                      type="text"
                      value={notesDraft[req.id] ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Private note (never shown publicly)"
                      className="min-h-[42px] flex-1 border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm text-[#142240]"
                    />
                    <button
                      type="button"
                      disabled={savingId === req.id}
                      onClick={() => void saveRow(req)}
                      className="min-h-[42px] bg-[#091D50] px-4 text-xs font-medium text-[#F8F7F2] hover:bg-[#0F2B70] whitespace-nowrap"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                {confirmDeleteId === req.id ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-red-800">Delete permanently?</span>
                    <button
                      type="button"
                      disabled={savingId === req.id}
                      onClick={() => void deleteRow(req.id)}
                      className="min-h-[36px] bg-red-700 px-3 font-medium text-white hover:bg-red-800"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[36px] border border-[#CFCAC0] px-3 text-[#142240]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(req.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-red-800 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function InvitationsPanel({ onMutated }: RefreshProp) {
  const [items, setItems] = useState<PastorInvitation[]>([]);
  const [filter, setFilter] = useState<'all' | InvitationStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ items: PastorInvitation[] }>('/api/admin/invitations', {
        auth: true,
      });
      setItems(res.items || []);
      const drafts: Record<number, string> = {};
      for (const r of res.items || []) drafts[r.id] = r.admin_notes || '';
      setNotesDraft(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load invitations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveRow(item: PastorInvitation, nextStatus?: InvitationStatus) {
    setSavingId(item.id);
    setNotice(null);
    try {
      const res = await apiRequest<{ item: PastorInvitation }>(
        `/api/admin/invitations/${item.id}`,
        {
          method: 'PATCH',
          auth: true,
          body: {
            workflow_status: nextStatus || item.workflow_status,
            admin_notes: notesDraft[item.id] ?? item.admin_notes,
          },
        }
      );
      setItems((prev) => prev.map((r) => (r.id === item.id ? res.item : r)));
      setNotice('Invitation updated.');
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingId(null);
    }
  }

  async function deleteRow(id: number) {
    setSavingId(id);
    try {
      await apiRequest(`/api/admin/invitations/${id}`, { method: 'DELETE', auth: true });
      setItems((prev) => prev.filter((r) => r.id !== id));
      setConfirmDeleteId(null);
      setNotice('Invitation deleted.');
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setSavingId(null);
    }
  }

  const visible = filter === 'all' ? items : items.filter((r) => r.workflow_status === filter);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Pastor Invitations</h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Review private invitations submitted for preaching, worship, prayer meetings, and events.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', ...INVITATION_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium ${
              filter === s
                ? 'bg-[#091D50] text-[#F8F7F2]'
                : 'border border-[#DEDAD0] bg-white text-[#142240] hover:border-[#091D50]'
            }`}
          >
            {s === 'all' ? `All (${items.length})` : formatWorkflowStatus(s)}
          </button>
        ))}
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

      {loading ? (
        <p className="text-sm text-[#4A5568]">Loading...</p>
      ) : visible.length === 0 ? (
        <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
          No invitations in this view.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((inv) => (
            <article key={inv.id} className="border border-[#DEDAD0] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECE9E0] pb-3">
                <div>
                  <p className="font-semibold text-[#091D50]">
                    {inv.requester_name}
                    {inv.organization ? ` (${inv.organization})` : ''}
                  </p>
                  <p className="text-xs text-[#4A5568]">
                    Received {formatDateTime(inv.created_at)} · #{inv.id}
                  </p>
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A6614]">
                  {formatWorkflowStatus(inv.workflow_status)}
                </span>
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs text-[#64748B]">Service Requested</dt>
                  <dd className="font-medium text-[#091D50]">{inv.requested_service}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Preferred Date / Time</dt>
                  <dd className="tabular-nums text-[#142240]">
                    {formatDisplayDate(inv.preferred_date)}
                    {inv.preferred_time ? ` · ${inv.preferred_time}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Contact Number</dt>
                  <dd className="tabular-nums text-[#142240]">{inv.contact_number}</dd>
                </div>
                {inv.email && (
                  <div>
                    <dt className="text-xs text-[#64748B]">Email</dt>
                    <dd className="break-all text-[#142240]">{inv.email}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-[#64748B]">City</dt>
                  <dd className="text-[#142240]">{inv.city}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Venue / Location</dt>
                  <dd className="text-[#142240]">{inv.venue}</dd>
                </div>
              </dl>

              {inv.additional_message && (
                <p className="mt-4 whitespace-pre-line border-t border-[#ECE9E0] pt-3 text-sm text-[#334155]">
                  {inv.additional_message}
                </p>
              )}

              <div className="mt-5 grid gap-3 border-t border-[#ECE9E0] pt-4 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <label
                    htmlFor={`inv-status-${inv.id}`}
                    className="block text-xs font-medium text-[#4A5568]"
                  >
                    Status
                  </label>
                  <select
                    id={`inv-status-${inv.id}`}
                    value={inv.workflow_status}
                    disabled={savingId === inv.id}
                    onChange={(e) => void saveRow(inv, e.target.value as InvitationStatus)}
                    className="mt-1 min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm text-[#142240]"
                  >
                    {INVITATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {formatWorkflowStatus(st)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-8">
                  <label
                    htmlFor={`inv-note-${inv.id}`}
                    className="block text-xs font-medium text-[#4A5568]"
                  >
                    Private Notes
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id={`inv-note-${inv.id}`}
                      type="text"
                      value={notesDraft[inv.id] ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [inv.id]: e.target.value }))
                      }
                      placeholder="Follow-up notes"
                      className="min-h-[42px] flex-1 border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm text-[#142240]"
                    />
                    <button
                      type="button"
                      disabled={savingId === inv.id}
                      onClick={() => void saveRow(inv)}
                      className="min-h-[42px] bg-[#091D50] px-4 text-xs font-medium text-[#F8F7F2] hover:bg-[#0F2B70] whitespace-nowrap"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                {confirmDeleteId === inv.id ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-red-800">Delete permanently?</span>
                    <button
                      type="button"
                      disabled={savingId === inv.id}
                      onClick={() => void deleteRow(inv.id)}
                      className="min-h-[36px] bg-red-700 px-3 font-medium text-white hover:bg-red-800"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[36px] border border-[#CFCAC0] px-3 text-[#142240]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(inv.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-red-800 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function ContactMessagesPanel({ onMutated }: RefreshProp) {
  const [items, setItems] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: ContactMessage[] }>('/api/admin/contact-messages', {
        auth: true,
      });
      setItems(res.items || []);
      const drafts: Record<number, string> = {};
      for (const r of res.items || []) drafts[r.id] = r.admin_notes || '';
      setNotesDraft(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load contact messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveRow(item: ContactMessage, nextStatus?: RequestStatus) {
    setSavingId(item.id);
    try {
      const res = await apiRequest<{ item: ContactMessage }>(
        `/api/admin/contact-messages/${item.id}`,
        {
          method: 'PATCH',
          auth: true,
          body: {
            workflow_status: nextStatus || item.workflow_status,
            admin_notes: notesDraft[item.id] ?? item.admin_notes,
          },
        }
      );
      setItems((prev) => prev.map((r) => (r.id === item.id ? res.item : r)));
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingId(null);
    }
  }

  async function deleteRow(id: number) {
    setSavingId(id);
    try {
      await apiRequest(`/api/admin/contact-messages/${id}`, { method: 'DELETE', auth: true });
      setItems((prev) => prev.filter((r) => r.id !== id));
      setConfirmDeleteId(null);
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Contact Messages</h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Private messages sent via the /contact/ page form.
        </p>
      </div>

      {error && (
        <div role="alert" className="border border-red-300 bg-red-50 p-3 text-xs text-red-900">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#4A5568]">Loading...</p>
      ) : items.length === 0 ? (
        <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
          No contact messages have been received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((msg) => (
            <article key={msg.id} className="border border-[#DEDAD0] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECE9E0] pb-3">
                <div>
                  <p className="font-serif text-xl font-semibold text-[#091D50]">{msg.subject}</p>
                  <p className="text-xs text-[#4A5568]">
                    From <strong className="text-[#142240]">{msg.name}</strong> ({msg.contact_info})
                    · {formatDateTime(msg.created_at)}
                  </p>
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A6614]">
                  {formatWorkflowStatus(msg.workflow_status)}
                </span>
              </div>

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#142240]">
                {msg.message}
              </p>

              <div className="mt-5 grid gap-3 border-t border-[#ECE9E0] pt-4 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <select
                    aria-label="Message status"
                    value={msg.workflow_status}
                    disabled={savingId === msg.id}
                    onChange={(e) => void saveRow(msg, e.target.value as RequestStatus)}
                    className="min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm text-[#142240]"
                  >
                    {REQUEST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {formatWorkflowStatus(st)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2 sm:col-span-8">
                  <input
                    type="text"
                    aria-label="Private admin notes"
                    value={notesDraft[msg.id] ?? ''}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({ ...prev, [msg.id]: e.target.value }))
                    }
                    placeholder="Private admin note"
                    className="min-h-[42px] flex-1 border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm text-[#142240]"
                  />
                  <button
                    type="button"
                    disabled={savingId === msg.id}
                    onClick={() => void saveRow(msg)}
                    className="min-h-[42px] bg-[#091D50] px-4 text-xs font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                {confirmDeleteId === msg.id ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-red-800">Delete permanently?</span>
                    <button
                      type="button"
                      onClick={() => void deleteRow(msg.id)}
                      className="min-h-[36px] bg-red-700 px-3 font-medium text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[36px] border border-[#CFCAC0] px-3"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(msg.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-red-800 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function HelpInquiriesSubPanel({ onMutated }: RefreshProp) {
  const [items, setItems] = useState<HelpInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: HelpInquiry[] }>('/api/admin/help-inquiries', {
        auth: true,
      });
      setItems(res.items || []);
      const drafts: Record<number, string> = {};
      for (const r of res.items || []) drafts[r.id] = r.admin_notes || '';
      setNotesDraft(drafts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveRow(item: HelpInquiry, nextStatus?: RequestStatus) {
    const res = await apiRequest<{ item: HelpInquiry }>(`/api/admin/help-inquiries/${item.id}`, {
      method: 'PATCH',
      auth: true,
      body: {
        workflow_status: nextStatus || item.workflow_status,
        admin_notes: notesDraft[item.id] ?? item.admin_notes,
      },
    });
    setItems((prev) => prev.map((r) => (r.id === item.id ? res.item : r)));
    onMutated();
  }

  async function deleteRow(id: number) {
    await apiRequest(`/api/admin/help-inquiries/${id}`, { method: 'DELETE', auth: true });
    setItems((prev) => prev.filter((r) => r.id !== id));
    setConfirmDeleteId(null);
    onMutated();
  }

  if (loading) return <p className="text-sm text-[#4A5568]">Loading private help inquiries...</p>;
  if (items.length === 0) {
    return (
      <div className="border border-[#DEDAD0] bg-white p-8 text-center text-sm text-[#4A5568]">
        No private help inquiries have been received yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((inq) => (
        <article key={inq.id} className="border border-[#DEDAD0] bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECE9E0] pb-2.5">
            <div>
              <p className="font-semibold text-[#091D50]">{inq.name}</p>
              <p className="text-xs text-[#4A5568]">
                {inq.contact_info}
                {inq.city ? ` · ${inq.city}` : ''} · {formatDateTime(inq.created_at)}
              </p>
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8A6614]">
              {formatWorkflowStatus(inq.workflow_status)}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm text-[#142240]">{inq.message}</p>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-[#ECE9E0] pt-3">
            <select
              aria-label="Inquiry status"
              value={inq.workflow_status}
              onChange={(e) => void saveRow(inq, e.target.value as RequestStatus)}
              className="min-h-[40px] border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-xs text-[#142240]"
            >
              {REQUEST_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {formatWorkflowStatus(st)}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Private notes"
              value={notesDraft[inq.id] ?? ''}
              onChange={(e) => setNotesDraft((prev) => ({ ...prev, [inq.id]: e.target.value }))}
              placeholder="Private note"
              className="min-h-[40px] flex-1 border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-xs text-[#142240]"
            />
            <button
              type="button"
              onClick={() => void saveRow(inq)}
              className="min-h-[40px] bg-[#091D50] px-3.5 text-xs font-medium text-[#F8F7F2]"
            >
              Save
            </button>
            {confirmDeleteId === inq.id ? (
              <>
                <button
                  type="button"
                  onClick={() => void deleteRow(inq.id)}
                  className="min-h-[40px] bg-red-700 px-3 text-xs font-medium text-white"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="min-h-[40px] border border-[#CFCAC0] px-2.5 text-xs"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(inq.id)}
                className="min-h-[40px] border border-red-200 px-3 text-xs text-red-800 hover:bg-red-50"
              >
                Delete
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
