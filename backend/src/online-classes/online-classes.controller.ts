// backend/src/online-classes/online-classes.controller.ts
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OptionalAuth } from '../auth/decorators/optional-auth.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  AdminConfirmEnrollmentDto,
  CreateOnlineClassDto,
  EnrollOnlineClassDto,
  OnlineClassPostDto,
  UpdateOnlineClassDto,
} from './online-classes.dto';
import { ONLINE_COVER_URL_PREFIX, onlineCoverUploadOptions } from '../uploads/online-cover-upload';
import { OnlineClassesService } from './online-classes.service';

type RequestUser = { userId: string; role: string } | null | undefined;

@Controller('online-classes')
export class OnlineClassesController {
  constructor(private service: OnlineClassesService) {}

  // ───────────── Админ (":id"-аас өмнө бүртгэнэ) ─────────────

  @Roles(Role.ADMIN)
  @Get('admin/classes')
  adminList() {
    return this.service.adminList();
  }

  @Roles(Role.ADMIN)
  @Get('admin/classes/:id')
  adminGet(@Param('id') id: string) {
    return this.service.adminGet(id);
  }

  @Roles(Role.ADMIN)
  @Post('admin/classes')
  adminCreate(@Body() dto: CreateOnlineClassDto) {
    return this.service.adminCreate(dto);
  }

  @Roles(Role.ADMIN)
  @Post('admin/upload-cover')
  @UseInterceptors(FileInterceptor('file', onlineCoverUploadOptions))
  uploadCover(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Зураг сонгоно уу');
    return { url: `${ONLINE_COVER_URL_PREFIX}${file.filename}` };
  }

  @Roles(Role.ADMIN)
  @Put('admin/classes/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: UpdateOnlineClassDto) {
    return this.service.adminUpdate(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('admin/classes/:id')
  adminDelete(@Param('id') id: string) {
    return this.service.adminDelete(id);
  }

  @Roles(Role.ADMIN)
  @Post('admin/classes/:id/posts')
  adminCreatePost(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: OnlineClassPostDto,
  ) {
    return this.service.adminCreatePost(id, userId, dto);
  }

  @Roles(Role.ADMIN)
  @Put('admin/classes/:id/posts/:postId')
  adminUpdatePost(@Param('id') id: string, @Param('postId') postId: string, @Body() dto: OnlineClassPostDto) {
    return this.service.adminUpdatePost(id, postId, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('admin/classes/:id/posts/:postId')
  adminDeletePost(@Param('id') id: string, @Param('postId') postId: string) {
    return this.service.adminDeletePost(id, postId);
  }

  @Roles(Role.ADMIN)
  @Post('admin/enrollments/:id/recheck')
  @HttpCode(HttpStatus.OK)
  adminRecheck(@Param('id') id: string) {
    return this.service.adminRecheck(id);
  }

  @Roles(Role.ADMIN)
  @Post('admin/enrollments/:id/confirm')
  @HttpCode(HttpStatus.OK)
  adminConfirm(@Param('id') id: string, @Body() dto: AdminConfirmEnrollmentDto) {
    return this.service.adminConfirm(id, dto);
  }

  // ───────────── QPay callback ─────────────

  @Public()
  @Get('qpay-callback')
  qpayCallbackGet(
    @Query('enrollment_id') enrollmentId?: string,
    @Query('payment_id') paymentId?: string,
    @Query('invoice_id') invoiceId?: string,
  ) {
    return this.service.handleQpayCallback(enrollmentId || (invoiceId ? undefined : paymentId), invoiceId);
  }

  @Public()
  @Post('qpay-callback')
  qpayCallbackPost(
    @Query('enrollment_id') enrollmentId?: string,
    @Query('payment_id') paymentId?: string,
    @Query('invoice_id') invoiceId?: string,
    @Body() body?: { enrollment_id?: string; payment_id?: string; invoice_id?: string },
  ) {
    return this.service.handleQpayCallback(
      enrollmentId || body?.enrollment_id || (invoiceId || body?.invoice_id ? undefined : paymentId || body?.payment_id),
      invoiceId || body?.invoice_id,
    );
  }

  // ───────────── Сурагч ─────────────

  /** Нийтлэгдсэн ангиуд — зочин ч үзнэ */
  @OptionalAuth()
  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.service.listPublic(user ?? null);
  }

  /** Миний төлсөн ангиуд */
  @Get('mine')
  mine(@CurrentUser('userId') userId: string) {
    return this.service.listMine(userId);
  }

  /** Дэлгэрэнгүй — төлсөн бол өрөөний мэдээлэлтэй */
  @OptionalAuth()
  @Get(':id')
  detail(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.service.getDetail(id, user ?? null);
  }

  /** Элсэх — QPay invoice үүсгэнэ */
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post(':id/enroll')
  @HttpCode(HttpStatus.OK)
  enroll(@Param('id') id: string, @CurrentUser('userId') userId: string, @Body() dto: EnrollOnlineClassDto) {
    return this.service.enroll(id, userId, dto);
  }

  /** Төлбөр шалгах (polling) */
  @Post(':id/check')
  @HttpCode(HttpStatus.OK)
  check(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.service.check(id, userId);
  }
}
