// backend/src/site-settings/site-settings.controller.ts
import { Body, Controller, Get, Patch } from '@nestjs/common';
import { Role } from '@prisma/client';
import { IsBoolean, IsOptional } from 'class-validator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { SiteSettingsService } from './site-settings.service';

export class UpdateSeasonalThemeDto {
  @IsOptional()
  @IsBoolean()
  newYear?: boolean;
}

/** Нэвтрэх шаардлагагүй — бүх хуудас (нүүр, нэвтрэх, апп) theme-ээ эндээс авна */
@Controller('public')
export class PublicSiteSettingsController {
  constructor(private settings: SiteSettingsService) {}

  @Public()
  @Get('seasonal-theme')
  seasonalTheme() {
    return this.settings.getSeasonalTheme();
  }
}

@Roles(Role.ADMIN)
@Controller('admin/site-settings')
export class AdminSiteSettingsController {
  constructor(private settings: SiteSettingsService) {}

  @Get('seasonal-theme')
  seasonalTheme() {
    return this.settings.getSeasonalTheme();
  }

  @Patch('seasonal-theme')
  updateSeasonalTheme(@Body() body: UpdateSeasonalThemeDto, @CurrentUser('userId') userId: string) {
    return this.settings.updateSeasonalTheme(body, userId);
  }
}
