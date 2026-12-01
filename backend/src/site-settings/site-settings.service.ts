// backend/src/site-settings/site-settings.service.ts
// Сайтын улирлын theme (шинэ жил г.м.) — admin асааж/унтраана, нийтэд уншигдана.
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const SEASONAL_THEME_KEY = 'seasonal_theme';

export type SeasonalTheme = {
  /** Шинэ жилийн theme: цас, малгайтай лого, мэндчилгээний тууз */
  newYear: boolean;
};

/** Мөр байхгүй үед — шинэ жилийн theme анхдагчаар асаалттай */
const DEFAULT_SEASONAL_THEME: SeasonalTheme = { newYear: true };

/** Нийтийн endpoint хуудас бүрт дуудагддаг тул богино кэш (нэг instance — PM2 fork) */
const CACHE_TTL_MS = 30_000;

@Injectable()
export class SiteSettingsService {
  private cache: { value: SeasonalTheme; at: number } | null = null;

  constructor(private prisma: PrismaService) {}

  async getSeasonalTheme(): Promise<SeasonalTheme> {
    if (this.cache && Date.now() - this.cache.at < CACHE_TTL_MS) return this.cache.value;
    const row = await this.prisma.siteSetting.findUnique({ where: { key: SEASONAL_THEME_KEY } });
    const value = parseSeasonalTheme(row?.value);
    this.cache = { value, at: Date.now() };
    return value;
  }

  async updateSeasonalTheme(patch: Partial<SeasonalTheme>, userId?: string): Promise<SeasonalTheme> {
    const current = await this.getSeasonalTheme();
    const next: SeasonalTheme = { ...current, ...patch };
    await this.prisma.siteSetting.upsert({
      where: { key: SEASONAL_THEME_KEY },
      create: { key: SEASONAL_THEME_KEY, value: next as Prisma.InputJsonObject, updatedById: userId ?? null },
      update: { value: next as Prisma.InputJsonObject, updatedById: userId ?? null },
    });
    this.cache = { value: next, at: Date.now() };
    return next;
  }
}

function parseSeasonalTheme(raw: Prisma.JsonValue | undefined): SeasonalTheme {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...DEFAULT_SEASONAL_THEME };
  const obj = raw as Record<string, unknown>;
  return {
    newYear: typeof obj.newYear === 'boolean' ? obj.newYear : DEFAULT_SEASONAL_THEME.newYear,
  };
}
