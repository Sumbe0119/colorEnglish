import { api } from '@/lib/api';

/** Улирлын theme — admin асааж/унтраана (backend: site_settings.seasonal_theme) */
export type SeasonalTheme = {
  newYear: boolean;
};

export async function getSeasonalTheme() {
  const { data } = await api.get<SeasonalTheme>('/public/seasonal-theme');
  return data;
}

export async function updateAdminSeasonalTheme(patch: Partial<SeasonalTheme>) {
  const { data } = await api.patch<SeasonalTheme>('/admin/site-settings/seasonal-theme', patch);
  return data;
}

/** Шинэ жилийн мэндчилгээнд гарах он: 11–12 сард дараа жил, 1–2 сард тухайн жил */
export function upcomingNewYear(now = new Date()) {
  return now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
}
