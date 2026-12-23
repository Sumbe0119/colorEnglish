// backend/src/online-classes/online-classes.dto.ts
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

const URL_OPTS = { require_protocol: true, protocols: ['http', 'https'] };

export class CreateOnlineClassDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  teacherName?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsString()
  @MaxLength(500)
  coverUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  scheduleText?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(100_000_000)
  priceMnt!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  capacity!: number;

  @IsISO8601()
  enrollStartsAt!: string;

  @IsISO8601()
  enrollEndsAt!: string;

  @IsISO8601()
  classStartsAt!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3650)
  vipDays!: number;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsUrl(URL_OPTS, { message: 'Холбоос http(s)://-ээр эхэлсэн байх ёстой' })
  @MaxLength(500)
  meetingUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class UpdateOnlineClassDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  teacherName?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsString()
  @MaxLength(500)
  coverUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  scheduleText?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(100_000_000)
  priceMnt?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  capacity?: number;

  @IsOptional()
  @IsISO8601()
  enrollStartsAt?: string;

  @IsOptional()
  @IsISO8601()
  enrollEndsAt?: string;

  @IsOptional()
  @IsISO8601()
  classStartsAt?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3650)
  vipDays?: number;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsUrl(URL_OPTS, { message: 'Холбоос http(s)://-ээр эхэлсэн байх ёстой' })
  @MaxLength(500)
  meetingUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class EnrollOnlineClassDto {
  /** Төлөгчийн утас — QPay invoice-ийн тайлбарт */
  @IsString()
  @Matches(/^\d{8}$/, { message: 'Утасны дугаар 8 оронтой тоо байх ёстой' })
  phone!: string;
}

export class OnlineClassPostDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string | null;

  @IsString()
  @MinLength(1)
  @MaxLength(10_000)
  body!: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsUrl(URL_OPTS, { message: 'Холбоос http(s)://-ээр эхэлсэн байх ёстой' })
  @MaxLength(500)
  linkUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;
}

export class AdminConfirmEnrollmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
