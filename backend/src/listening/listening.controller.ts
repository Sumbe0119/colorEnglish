// backend/src/listening/listening.controller.ts
// Сонсох тоглоом — нэвтэрсэн хэрэглэгч (global JwtAuthGuard); /listening/admin/* зөвхөн ADMIN / EDITOR.
// Зочинд (@OptionalAuth): клипийн жагсаалт, нэг клип, үгийн тайлбар, оролдлогын үнэлгээ (хадгалахгүй). /progress нэвтрэлт шаардана.
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OptionalAuth } from '../auth/decorators/optional-auth.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateClipDto, SubmitAttemptDto, UpdateClipDto } from './listening.dto';
import { ListeningService } from './listening.service';
import { WordInfoService } from './word-info.service';

@Controller('listening')
export class ListeningController {
  constructor(
    private readonly listening: ListeningService,
    private readonly words: WordInfoService,
  ) {}

  /** Зочин (нэвтрээгүй) ч жагсаалтыг харна — хэрэглэгчийн явцгүй (wordDone = 0) */
  @Get('clips')
  @OptionalAuth()
  list(@CurrentUser('userId') userId: string | undefined) {
    return this.listening.listPublished(userId);
  }

  /** Зочин ч клипийг тоглоход шаардлагатай өгөгдлийг авна (оролдлогын түүхгүй) — нэг туршилтын тоглолт */
  @Get('clips/:id')
  @OptionalAuth()
  clip(@CurrentUser('userId') userId: string | undefined, @Param('id') id: string) {
    return this.listening.getClip(id, userId);
  }

  @Get('progress')
  progress(@CurrentUser('userId') userId: string) {
    return this.listening.progress(userId);
  }

  /** Зочин: үнэлгээ (feedback) буцаана, юу ч хадгалахгүй / оноо бүртгэхгүй. Нэвтэрсэн: оролдлого + оноо хадгална */
  @Post('attempts')
  @OptionalAuth()
  @HttpCode(HttpStatus.OK)
  submit(@CurrentUser('userId') userId: string | undefined, @Body() dto: SubmitAttemptDto) {
    return userId ? this.listening.submitAttempt(userId, dto) : this.listening.evaluateGuestAttempt(dto);
  }

  /**
   * Үгийн тайлбар (кэштэй). ?context=<өгүүлбэр> өгвөл контекст утгыг нэмнэ.
   * Зочинд зөвхөн кэш / энгийн тайлбар — Claude дуудахгүй, DB-д бичихгүй (зардал, spam-аас сэргийлнэ).
   */
  @Get('words/:word')
  @OptionalAuth()
  word(@CurrentUser('userId') userId: string | undefined, @Param('word') word: string, @Query('context') context?: string) {
    const ctx = context?.slice(0, 300);
    return userId ? this.words.getOrCreate(word, ctx) : this.words.getForGuest(word.slice(0, 60), ctx);
  }

  // ---------- Админ ----------

  @Get('admin/clips')
  @Roles(Role.ADMIN, Role.EDITOR)
  adminList() {
    return this.listening.adminList();
  }

  @Post('admin/clips')
  @Roles(Role.ADMIN, Role.EDITOR)
  adminCreate(@Body() dto: CreateClipDto) {
    return this.listening.adminCreate(dto);
  }

  @Patch('admin/clips/:id')
  @Roles(Role.ADMIN, Role.EDITOR)
  adminUpdate(@Param('id') id: string, @Body() dto: UpdateClipDto) {
    return this.listening.adminUpdate(id, dto);
  }

  @Post('admin/clips/:id/refetch')
  @Roles(Role.ADMIN, Role.EDITOR)
  adminRefetch(@Param('id') id: string) {
    return this.listening.adminRefetch(id);
  }

  @Delete('admin/clips/:id')
  @Roles(Role.ADMIN, Role.EDITOR)
  adminDelete(@Param('id') id: string) {
    return this.listening.adminDelete(id);
  }

  @Post('admin/words/:word/regenerate')
  @Roles(Role.ADMIN, Role.EDITOR)
  regenerate(@Param('word') word: string) {
    return this.words.getOrCreate(word, undefined, true);
  }

  @Get('admin/ai-status')
  @Roles(Role.ADMIN, Role.EDITOR)
  aiStatus() {
    return { ai: this.words.isAiConfigured() };
  }

  /** Бүх нийтэлсэн клипийн үгийн тайлбарыг урьдчилан бэлтгэнэ (байгааг алгасна) */
  @Post('admin/words/warm')
  @Roles(Role.ADMIN, Role.EDITOR)
  warm() {
    return this.listening.warmAll();
  }
}
