import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../lib/api.ts';
import type { PublicMinistryProfile, PublicSiteSettings } from '../shared/types.ts';

const FALLBACK_SETTINGS: PublicSiteSettings = {
  brand_name: 'JUGNOO A RAY OF HOPE',
  tagline: 'Share Faith • Serve People • Bring Hope',
  base_city: 'Lahore, Pakistan',
  phones: [
    {
      id: 'phone1',
      display: '+92 323 4280546',
      tel: '+923234280546',
      whatsapp_enabled: false,
      whatsapp_number: '',
    },
    {
      id: 'phone2',
      display: '+92 333 4782491',
      tel: '+923334782491',
      whatsapp_enabled: false,
      whatsapp_number: '',
    },
  ],
  verified_email: null,
  logo_url: null,
  logo_alt: 'JUGNOO A RAY OF HOPE',
  use_uploaded_logo: false,
  poster_url: '/assets/aistudio/JUGNOO__A_Ray_of_Hope_Poster_15087118.png',
  show_poster_on_home: true,
  show_poster_on_about: true,
  scripture_text:
    'Each of you should use whatever gift you have received to serve others, as faithful stewards of God’s grace.',
  scripture_reference: '1 Peter 4:10',
  push_configured: false,
  vapid_public_key: null,
};

const FALLBACK_PROFILE: PublicMinistryProfile = {
  leader_name: 'Pastor Mushtaq Afzal Bhatti',
  ministry_type: 'Independent Christian Ministry',
  base_city: 'Lahore, Pakistan',
  short_intro:
    'Pastor Mushtaq Afzal Bhatti is an independent Christian minister based in Lahore, Pakistan, serving people through Bible preaching, worship, prayer gatherings, and practical community care across different churches and locations.',
  personal_introduction:
    'Pastor Mushtaq Afzal Bhatti leads JUGNOO A RAY OF HOPE, an independent Christian ministry based in Lahore, Pakistan. He visits and serves in different churches and locations—sharing Bible messages, participating in or leading worship when invited, joining in prayer gatherings, and helping people in the community.',
  education: null,
  ministry_history: null,
  additional_details: null,
  ministry_sections: [],
  updated_at: '',
};

interface SiteContextValue {
  settings: PublicSiteSettings;
  profile: PublicMinistryProfile;
  loading: boolean;
  refreshSite: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue>({
  settings: FALLBACK_SETTINGS,
  profile: FALLBACK_PROFILE,
  loading: true,
  refreshSite: async () => {},
});

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PublicSiteSettings>(FALLBACK_SETTINGS);
  const [profile, setProfile] = useState<PublicMinistryProfile>(FALLBACK_PROFILE);
  const [loading, setLoading] = useState(true);

  const refreshSite = useCallback(async () => {
    try {
      const data = await apiRequest<{
        settings: PublicSiteSettings;
        profile: PublicMinistryProfile;
      }>('/api/public/site');
      setSettings(data.settings);
      setProfile(data.profile);
    } catch {
      // Retain verified fallback copy so page stays readable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSite();
  }, [refreshSite]);

  return (
    <SiteContext.Provider value={{ settings, profile, loading, refreshSite }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
