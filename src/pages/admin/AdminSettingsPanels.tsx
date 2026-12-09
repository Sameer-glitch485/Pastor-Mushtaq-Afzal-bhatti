import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, BellOff, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useSite } from '../../context/SiteContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { MinistryProfile, SiteSettings } from '../../shared/types.ts';
import { ImageUploadField } from './ImageUploadField.tsx';

// ============================================================================
// 10. PASTOR BIOGRAPHY & MINISTRY SECTIONS
// ============================================================================
export function BiographyAdminPanel() {
  const { refreshSite } = useSite();
  const [profile, setProfile] = useState<MinistryProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ profile: MinistryProfile }>('/api/admin/profile', { auth: true })
      .then((res) => setProfile(res.profile))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load profile.'));
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiRequest<{ profile: MinistryProfile }>('/api/admin/profile', {
        method: 'PUT',
        auth: true,
        body: profile,
      });
      setProfile(res.profile);
      await refreshSite();
      setNotice('Biography and ministry page sections saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save biography.');
    } finally {
      setSaving(false);
    }
  }

  if (!profile) return <p className="text-sm text-[#4A5568]">Loading biography settings...</p>;

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-8">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
          Pastor Biography &amp; Ministry Page
        </h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Unconfirmed details (education, degree, history) remain hidden publicly until you enter
          accurate information and check “Show publicly”.
        </p>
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

      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">Introduction</h3>
        <div>
          <label htmlFor="bio-short" className="block text-sm font-medium text-[#091D50]">
            Homepage Short Introduction
          </label>
          <textarea
            id="bio-short"
            rows={3}
            value={profile.short_intro}
            onChange={(e) => setProfile({ ...profile, short_intro: e.target.value })}
            className="mt-1 w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="bio-full" className="block text-sm font-medium text-[#091D50]">
            About Pastor Personal Introduction
          </label>
          <textarea
            id="bio-full"
            rows={5}
            value={profile.personal_introduction}
            onChange={(e) => setProfile({ ...profile, personal_introduction: e.target.value })}
            className="mt-1 w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
            Education / Degree (Optional — Hidden by Default)
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#091D50]">
            <input
              type="checkbox"
              checked={profile.show_education}
              onChange={(e) => setProfile({ ...profile, show_education: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show verified education publicly</span>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edu-deg" className="block text-xs font-medium text-[#4A5568]">
              Exact Degree Name
            </label>
            <input
              id="edu-deg"
              type="text"
              value={profile.education_degree}
              onChange={(e) => setProfile({ ...profile, education_degree: e.target.value })}
              className="mt-1 min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edu-sub" className="block text-xs font-medium text-[#4A5568]">
              Subject / Field
            </label>
            <input
              id="edu-sub"
              type="text"
              value={profile.education_subject}
              onChange={(e) => setProfile({ ...profile, education_subject: e.target.value })}
              className="mt-1 min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edu-inst" className="block text-xs font-medium text-[#4A5568]">
              Educational Institution
            </label>
            <input
              id="edu-inst"
              type="text"
              value={profile.education_institution}
              onChange={(e) => setProfile({ ...profile, education_institution: e.target.value })}
              className="mt-1 min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edu-year" className="block text-xs font-medium text-[#4A5568]">
              Graduation Year
            </label>
            <input
              id="edu-year"
              type="text"
              maxLength={20}
              value={profile.education_year}
              onChange={(e) => setProfile({ ...profile, education_year: e.target.value })}
              className="mt-1 min-h-[42px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-2xl font-semibold text-[#091D50]">Ministry History</h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#091D50]">
            <input
              type="checkbox"
              checked={profile.show_ministry_history}
              onChange={(e) => setProfile({ ...profile, show_ministry_history: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show publicly</span>
          </label>
        </div>
        <textarea
          rows={4}
          aria-label="Ministry history"
          value={profile.ministry_history}
          onChange={(e) => setProfile({ ...profile, ministry_history: e.target.value })}
          placeholder="Enter only verified ministry background details..."
          className="w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE9E0] pt-4">
          <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
            Additional Verified Details
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#091D50]">
            <input
              type="checkbox"
              checked={profile.show_additional_details}
              onChange={(e) =>
                setProfile({ ...profile, show_additional_details: e.target.checked })
              }
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show publicly</span>
          </label>
        </div>
        <textarea
          rows={3}
          aria-label="Additional verified ministry details"
          value={profile.additional_details}
          onChange={(e) => setProfile({ ...profile, additional_details: e.target.value })}
          className="w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm"
        />
      </div>

      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
          Ministry Page Sections (/ministry/)
        </h3>
        <div className="space-y-5">
          {profile.ministry_sections.map((sec, idx) => (
            <div key={sec.id} className="space-y-2 border-t border-[#ECE9E0] pt-4 first:border-t-0 first:pt-0">
              <p className="text-xs font-semibold text-[#8A6614]">Section {idx + 1}</p>
              <input
                type="text"
                aria-label={`Section ${idx + 1} title`}
                value={sec.title}
                onChange={(e) => {
                  const next = [...profile.ministry_sections];
                  next[idx] = { ...sec, title: e.target.value };
                  setProfile({ ...profile, ministry_sections: next });
                }}
                className="min-h-[40px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm font-medium"
              />
              <input
                type="text"
                aria-label={`Section ${idx + 1} summary`}
                value={sec.summary}
                onChange={(e) => {
                  const next = [...profile.ministry_sections];
                  next[idx] = { ...sec, summary: e.target.value };
                  setProfile({ ...profile, ministry_sections: next });
                }}
                placeholder="Short summary"
                className="min-h-[40px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-xs"
              />
              <textarea
                rows={2}
                aria-label={`Section ${idx + 1} details`}
                value={sec.details}
                onChange={(e) => {
                  const next = [...profile.ministry_sections];
                  next[idx] = { ...sec, details: e.target.value };
                  setProfile({ ...profile, ministry_sections: next });
                }}
                className="w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="min-h-[46px] bg-[#091D50] px-6 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70] disabled:opacity-60"
      >
        {saving ? 'Saving Biography...' : 'Save Biography & Ministry Sections'}
      </button>
    </form>
  );
}

// ============================================================================
// 11. CONTACT SETTINGS
// ============================================================================
export function ContactSettingsAdminPanel() {
  const { refreshSite } = useSite();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ settings: SiteSettings }>('/api/admin/settings', { auth: true })
      .then((res) => setSettings(res.settings))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load settings.'));
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiRequest<{ settings: SiteSettings }>('/api/admin/settings', {
        method: 'PUT',
        auth: true,
        body: settings,
      });
      setSettings(res.settings);
      await refreshSite();
      setNotice('Contact settings updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save contact settings.');
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <p className="text-sm text-[#4A5568]">Loading contact settings...</p>;

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Contact Settings</h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Control each phone number independently, confirm WhatsApp availability before showing a
          WhatsApp button, and verify your email before publishing it.
        </p>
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

      {/* Verification reminder about Phone 2 discrepancy */}
      <div className="flex gap-3 border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <p className="font-semibold">Please Verify Phone Number 2 Digits</p>
          <p className="mt-0.5">
            Your project brief listed raw digits <code>03334738491</code> and formatted display{' '}
            <code>+92 333 4782491</code> (note <code>4738</code> vs <code>4782</code>). Update the
            display value below to match your exact active number.
          </p>
        </div>
      </div>

      {/* Phone 1 */}
      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">Phone Number 1</h3>
        <div>
          <label htmlFor="p1-disp" className="block text-xs font-medium text-[#4A5568]">
            Display Format
          </label>
          <input
            id="p1-disp"
            type="text"
            value={settings.phone1_display}
            onChange={(e) => setSettings({ ...settings, phone1_display: e.target.value })}
            className="mt-1 min-h-[44px] w-full max-w-sm border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-6">
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.phone1_show}
              onChange={(e) => setSettings({ ...settings, phone1_show: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show phone number publicly</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.phone1_whatsapp}
              onChange={(e) => setSettings({ ...settings, phone1_whatsapp: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Enable WhatsApp contact button (confirm active first)</span>
          </label>
        </div>
      </div>

      {/* Phone 2 */}
      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">Phone Number 2</h3>
        <div>
          <label htmlFor="p2-disp" className="block text-xs font-medium text-[#4A5568]">
            Display Format
          </label>
          <input
            id="p2-disp"
            type="text"
            value={settings.phone2_display}
            onChange={(e) => setSettings({ ...settings, phone2_display: e.target.value })}
            className="mt-1 min-h-[44px] w-full max-w-sm border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-6">
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.phone2_show}
              onChange={(e) => setSettings({ ...settings, phone2_show: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show phone number publicly</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.phone2_whatsapp}
              onChange={(e) => setSettings({ ...settings, phone2_whatsapp: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Enable WhatsApp contact button (confirm active first)</span>
          </label>
        </div>
      </div>

      {/* Email (hidden until verified) */}
      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
          Public Email Address (Hidden Until Verified)
        </h3>
        <p className="text-xs leading-relaxed text-[#4A5568]">
          The unverified draft email provided earlier contained a likely spelling error and space,
          so it was intentionally NOT published. Enter your verified email address below and check
          both boxes when ready to display it publicly.
        </p>
        <div>
          <label htmlFor="pub-email" className="block text-xs font-medium text-[#4A5568]">
            Verified Email Address
          </label>
          <input
            id="pub-email"
            type="email"
            value={settings.public_email}
            onChange={(e) => setSettings({ ...settings, public_email: e.target.value })}
            placeholder="Enter verified email address"
            className="mt-1 min-h-[44px] w-full max-w-md border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
          />
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-6">
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.email_verified}
              onChange={(e) => setSettings({ ...settings, email_verified: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>I confirm this email address is spelled correctly and verified</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.show_email}
              onChange={(e) => setSettings({ ...settings, show_email: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show email on public site</span>
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="min-h-[46px] bg-[#091D50] px-6 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70] disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Save Contact Settings'}
      </button>
    </form>
  );
}

// ============================================================================
// 12. BRANDING & LOGO SETTINGS
// ============================================================================
export function BrandingAdminPanel() {
  const { refreshSite } = useSite();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ settings: SiteSettings }>('/api/admin/settings', { auth: true })
      .then((res) => setSettings(res.settings))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load settings.'));
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiRequest<{ settings: SiteSettings }>('/api/admin/settings', {
        method: 'PUT',
        auth: true,
        body: settings,
      });
      setSettings(res.settings);
      await refreshSite();
      setNotice('Branding settings updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save branding.');
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return <p className="text-sm text-[#4A5568]">Loading branding settings...</p>;

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Branding / Logo</h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          The header currently displays a clean text-based wordmark with a simple symbol until you
          upload and enable an official JUGNOO logo.
        </p>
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

      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <div>
          <label className="block text-xs font-medium text-[#4A5568]">Exact Brand Name</label>
          <p className="mt-1 font-serif text-2xl font-bold text-[#091D50]">{settings.brand_name}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="br-tag" className="block text-xs font-medium text-[#4A5568]">
              Tagline
            </label>
            <input
              id="br-tag"
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="br-city" className="block text-xs font-medium text-[#4A5568]">
              Base City
            </label>
            <input
              id="br-city"
              type="text"
              value={settings.base_city}
              onChange={(e) => setSettings({ ...settings, base_city: e.target.value })}
              className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">Official Logo Upload</h3>
        <ImageUploadField
          id="brand-logo-upload"
          label="Upload JUGNOO Logo (proportions preserved)"
          value={settings.logo_url}
          onChange={(url) =>
            setSettings({
              ...settings,
              logo_url: url,
              use_uploaded_logo: Boolean(url) ? settings.use_uploaded_logo : false,
            })
          }
          helperText="PNG or WebP with transparent background works best (max 5 MB). Kept at natural aspect ratio."
        />
        {settings.logo_url && (
          <>
            <div>
              <label htmlFor="logo-alt" className="block text-xs font-medium text-[#4A5568]">
                Logo Alt Text
              </label>
              <input
                id="logo-alt"
                type="text"
                value={settings.logo_alt}
                onChange={(e) => setSettings({ ...settings, logo_alt: e.target.value })}
                className="mt-1 min-h-[42px] w-full max-w-md border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
              <input
                type="checkbox"
                checked={settings.use_uploaded_logo}
                onChange={(e) => setSettings({ ...settings, use_uploaded_logo: e.target.checked })}
                className="h-4 w-4 accent-[#091D50]"
              />
              <span>Display uploaded official logo in header and footer</span>
            </label>
          </>
        )}
      </div>

      <div className="space-y-3 border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
          Supplied Ministry Poster
        </h3>
        <p className="text-xs text-[#4A5568]">
          Control where your supplied official JUGNOO A RAY OF HOPE poster is displayed. Its
          original proportions and artwork are kept completely intact.
        </p>
        <div className="flex flex-col gap-2.5 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.show_poster_on_home}
              onChange={(e) => setSettings({ ...settings, show_poster_on_home: e.target.checked })}
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show ministry poster in Home page hero</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#142240]">
            <input
              type="checkbox"
              checked={settings.show_poster_on_about}
              onChange={(e) =>
                setSettings({ ...settings, show_poster_on_about: e.target.checked })
              }
              className="h-4 w-4 accent-[#091D50]"
            />
            <span>Show ministry poster on About Pastor page</span>
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="min-h-[46px] bg-[#091D50] px-6 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
      >
        {saving ? 'Saving...' : 'Save Branding Settings'}
      </button>
    </form>
  );
}

// ============================================================================
// 13. NOTIFICATION SETTINGS (Optional Web Push)
// ============================================================================
export function NotificationsAdminPanel() {
  const [info, setInfo] = useState<{
    configured: boolean;
    has_public_key: boolean;
    has_private_key: boolean;
    has_subject: boolean;
    subscriber_count: number;
  } | null>(null);

  useEffect(() => {
    apiRequest<{
      configured: boolean;
      has_public_key: boolean;
      has_private_key: boolean;
      has_subject: boolean;
      subscriber_count: number;
    }>('/api/admin/notifications', { auth: true })
      .then(setInfo)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">
          Browser Push Notification Settings
        </h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Optional Web Push alerts for visitors who explicitly subscribe. Core website features work
          completely without push notifications.
        </p>
      </div>

      {!info ? (
        <p className="text-sm text-[#4A5568]">Checking server configuration...</p>
      ) : (
        <div className="space-y-5 border border-[#DEDAD0] bg-white p-6">
          <div className="flex items-start gap-3">
            {info.configured ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            ) : (
              <BellOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            )}
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#091D50]">
                {info.configured
                  ? 'Web Push Notifications Enabled'
                  : 'Web Push Notifications Disabled (Not Configured)'}
              </h3>
              <p className="mt-1 text-sm text-[#4A5568]">
                {info.configured
                  ? `VAPID keys are detected on the server. Visitors can subscribe from the site footer. Active subscriptions: ${info.subscriber_count}.`
                  : 'Push notification credentials are not set in the server environment. The public subscription button is cleanly hidden so visitors are never shown fake alerts.'}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-[#ECE9E0] border-y border-[#ECE9E0] text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-[#4A5568]">VAPID_PUBLIC_KEY</dt>
              <dd className="font-medium text-[#091D50]">
                {info.has_public_key ? 'Configured' : 'Not set'}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#4A5568]">VAPID_PRIVATE_KEY (server-only)</dt>
              <dd className="font-medium text-[#091D50]">
                {info.has_private_key ? 'Configured (hidden)' : 'Not set'}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#4A5568]">VAPID_SUBJECT</dt>
              <dd className="font-medium text-[#091D50]">
                {info.has_subject ? 'Configured' : 'Not set'}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#4A5568]">Service Worker</dt>
              <dd className="font-medium text-[#091D50]">Ready at /sw.js</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#4A5568]">Saved Subscriptions</dt>
              <dd className="tabular-nums font-medium text-[#091D50]">{info.subscriber_count}</dd>
            </div>
          </dl>

          {!info.configured && (
            <div className="bg-[#F8F7F2] p-4 text-xs leading-relaxed text-[#334155]">
              <p className="font-semibold text-[#091D50]">Setup Notice for Production:</p>
              <p className="mt-1">
                Generate a VAPID key pair using a standard Web Push tool, then add{' '}
                <code>VAPID_PUBLIC_KEY</code>, <code>VAPID_PRIVATE_KEY</code>, and{' '}
                <code>VAPID_SUBJECT</code> (e.g. <code>mailto:your-verified@email</code>) to Google
                Cloud Secret Manager / environment variables. Never expose{' '}
                <code>VAPID_PRIVATE_KEY</code> to browser JavaScript.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 14. ACCOUNT SECURITY
// ============================================================================
export function SecurityAdminPanel() {
  const { status, logoutAll } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/auth/change-password', {
        method: 'POST',
        auth: true,
        body: {
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        },
      });
      setNotice(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-[#091D50]">Account Security</h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Single-administrator account controls and password management.
        </p>
      </div>

      <div className="border border-[#DEDAD0] bg-white p-6">
        <div className="flex items-center gap-2 text-[#091D50]">
          <ShieldCheck className="h-5 w-5 text-[#8A6614]" aria-hidden="true" />
          <h3 className="font-serif text-2xl font-semibold">Active Protections</h3>
        </div>
        <dl className="mt-4 divide-y divide-[#ECE9E0] text-sm">
          <div className="flex justify-between py-2.5">
            <dt className="text-[#4A5568]">Signed-in Username</dt>
            <dd className="font-medium text-[#091D50]">{status.username}</dd>
          </div>
          <div className="flex justify-between py-2.5">
            <dt className="text-[#4A5568]">Public Registration</dt>
            <dd className="font-medium text-emerald-800">Disabled</dd>
          </div>
          <div className="flex justify-between py-2.5">
            <dt className="text-[#4A5568]">Password Hashing</dt>
            <dd className="font-medium text-[#091D50]">scrypt (per-account random salt)</dd>
          </div>
          <div className="flex justify-between py-2.5">
            <dt className="text-[#4A5568]">Login Throttling</dt>
            <dd className="font-medium text-[#091D50]">Active (5 failed attempts / 15 min)</dd>
          </div>
          <div className="flex justify-between py-2.5">
            <dt className="text-[#4A5568]">Session Token Storage</dt>
            <dd className="font-medium text-[#091D50]">In-memory only (not in localStorage)</dd>
          </div>
        </dl>
      </div>

      <div className="border border-[#DEDAD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#091D50]">Change Password</h3>
        {status.env_override ? (
          <p className="mt-2 text-sm text-[#4A5568]">
            Password is managed through the server <code>ADMIN_PASSWORD</code> environment variable.
            Update it in your Cloud Run / Secrets settings to change it.
          </p>
        ) : (
          <form onSubmit={(e) => void handleChangePassword(e)} className="mt-4 max-w-md space-y-4">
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
            <div>
              <label htmlFor="sec-cur" className="block text-sm font-medium text-[#091D50]">
                Current Password
              </label>
              <input
                id="sec-cur"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sec-new" className="block text-sm font-medium text-[#091D50]">
                New Strong Password
              </label>
              <input
                id="sec-new"
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
              />
              <p className="mt-1 text-xs text-[#64748B]">
                At least 10 characters with uppercase, lowercase, and a number.
              </p>
            </div>
            <div>
              <label htmlFor="sec-conf" className="block text-sm font-medium text-[#091D50]">
                Confirm New Password
              </label>
              <input
                id="sec-conf"
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] bg-[#091D50] px-5 text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70] disabled:opacity-60"
            >
              {busy ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>

      <div className="border border-red-200 bg-white p-6">
        <h3 className="font-serif text-xl font-semibold text-red-900">Sign Out All Devices</h3>
        <p className="mt-1 text-xs text-[#4A5568]">
          Revokes all active administrator sessions immediately, including this browser tab.
        </p>
        <button
          type="button"
          onClick={() => void logoutAll()}
          className="mt-4 min-h-[42px] border border-red-700 px-4 text-xs font-semibold text-red-800 hover:bg-red-700 hover:text-white"
        >
          Revoke All Sessions &amp; Sign Out
        </button>
      </div>
    </div>
  );
}
