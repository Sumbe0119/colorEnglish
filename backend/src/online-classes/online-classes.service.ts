import { verifiedPayment } from './verified-payment';
// backend/src/online-classes/online-classes.service.ts
// Online анги: админ анги нээнэ (үнэ, элсэлтийн хугацаа, суудлын тоо) → сурагч QPay-ээр төлнө →
// төлсөн сурагч ангийн өрөөнд орж мэдээлэл харна → хичээл эхлэх өдрөөс VIP эрх автоматаар нээгдэнэ.
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OnlineClass,
  OnlineClassEnrollment,
  PaymentStatus,
  Prisma,
  SubscriptionStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QpayService } from '../subscriptions/qpay.service';
import { onlineCoverPath, removeOnlineCoverFile } from '../uploads/online-cover-upload';
import {
  AdminConfirmEnrollmentDto,
  CreateOnlineClassDto,
  EnrollOnlineClassDto,
  OnlineClassPostDto,
  UpdateOnlineClassDto,
} from './online-classes.dto';

/** Online ангиас олгосон VIP-ийн subscription.plan (хэрэглэгч өмнө нь VIP биш байсан үед) */
export const ONLINE_CLASS_PLAN = 'ONLINE_CLASS';

/** Төлөөгүй invoice суудлыг энэ хугацаанд түр барина (бусад нь дүүрсэн гэж харна) */
const SEAT_HOLD_MS = 30 * 60 * 1000;
/** Pending төлбөр шалгах + VIP олгох давтамж */
const SWEEP_INTERVAL_MS = 2 * 60 * 1000;
/** Invoice үүссэнээс хойш энэ хугацаанд л QPay-аас шалгана; хуучин нь EXPIRED */
const PENDING_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SWEEP_BATCH = 20;
const DAY_MS = 86_400_000;

export type OnlineActivationSource = 'QPAY_CALLBACK' | 'USER_CHECK' | 'SWEEP' | 'ADMIN_RECHECK' | 'ADMIN_MANUAL';

/** Сурагчид харагдах элсэлтийн төлөв */
export type EnrollState = 'UPCOMING' | 'OPEN' | 'FULL' | 'CLOSED';

type Viewer = { userId: string; role: string } | null;

type QpayBankUrl = { name: string; description?: string; logo?: string; link: string };

function parseBankUrls(raw: Prisma.JsonValue | null): QpayBankUrl[] {
  if (!Array.isArray(raw)) return [];
  const out: QpayBankUrl[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    if (typeof row.link !== 'string' || !row.link) continue;
    out.push({
      name: typeof row.name === 'string' ? row.name : 'Банк',
      link: row.link,
      ...(typeof row.description === 'string' ? { description: row.description } : {}),
      ...(typeof row.logo === 'string' ? { logo: row.logo } : {}),
    });
  }
  return out;
}

function isStaff(viewer: Viewer) {
  return viewer?.role === 'ADMIN' || viewer?.role === 'EDITOR';
}

function emptyToNull(v: string | null | undefined) {
  if (v === undefined) return undefined;
  const t = v?.trim();
  return t ? t : null;
}

function displayName(u: { email: string; firstName: string | null; lastName: string | null }) {
  return [u.firstName, u.lastName].filter(Boolean).join(' ').trim() || u.email.split('@')[0];
}

@Injectable()
export class OnlineClassesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OnlineClassesService.name);
  private sweepTimer: NodeJS.Timeout | null = null;
  private vipTimer?: NodeJS.Timeout;
  private granting = false;
  private sweeping = false;

  constructor(
    private prisma: PrismaService,
    private qpay: QpayService,
    private config: ConfigService,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    void this.refreshVip();
    this.vipTimer = setInterval(() => void this.refreshVip(), 30_000);
    this.vipTimer.unref?.();
    this.sweepTimer = setInterval(() => void this.sweep(), SWEEP_INTERVAL_MS);
    this.sweepTimer.unref?.();
    setTimeout(() => void this.sweep(), 35_000).unref?.();
  }

  onModuleDestroy() {
    if (this.vipTimer) clearInterval(this.vipTimer);
    if (this.sweepTimer) clearInterval(this.sweepTimer);
    this.sweepTimer = null;
  }

  // ───────────── Сурагч ─────────────

  /** Нийтлэгдсэн ангиуд — зочин ч үзнэ; нэвтэрсэн бол өөрийн төлөвтэй */
  async listPublic(viewer: Viewer) {
    const classes = await this.prisma.onlineClass.findMany({
      where: { isPublished: true },
      orderBy: [{ classStartsAt: 'desc' }],
    });
    const seats = await this.seatCounts(classes.map((c) => c.id));
    const mine = viewer
      ? await this.prisma.onlineClassEnrollment.findMany({
          where: { userId: viewer.userId, classId: { in: classes.map((c) => c.id) } },
          select: { classId: true, paymentStatus: true },
        })
      : [];
    const myStatus = new Map(mine.map((e) => [e.classId, e.paymentStatus]));
    return classes.map((c) => ({
      ...this.publicClass(c, seats.get(c.id)),
      myStatus: myStatus.get(c.id) ?? null,
    }));
  }

  /** Ангийн дэлгэрэнгүй — төлсөн (эсвэл staff) бол өрөөний мэдээлэлтэй */
  async getDetail(id: string, viewer: Viewer) {
    const cls = await this.prisma.onlineClass.findUnique({ where: { id } });
    if (!cls || (!cls.isPublished && !isStaff(viewer))) throw new NotFoundException('Анги олдсонгүй');

    const seats = (await this.seatCounts([cls.id])).get(cls.id);
    let enrollment = viewer
      ? await this.prisma.onlineClassEnrollment.findUnique({
          where: { classId_userId: { classId: cls.id, userId: viewer.userId } },
        })
      : null;

    if (enrollment?.paymentStatus === PaymentStatus.PAID && !enrollment.vipGrantedAt &&
        cls.vipDays > 0 && cls.classStartsAt.getTime() <= Date.now()) {
      try {
        await this.grantVip(enrollment.id);
        enrollment = await this.prisma.onlineClassEnrollment.findUnique({ where: { id: enrollment.id } });
      } catch (err) {
        this.logger.error('Class VIP activation will be retried', err as Error);
      }
    }
    const canEnterRoom = isStaff(viewer) || enrollment?.paymentStatus === PaymentStatus.PAID;
    return {
      ...this.publicClass(cls, seats),
      qpayReady: this.qpay.isConfigured(),
      enrollment: enrollment ? this.enrollmentView(enrollment) : null,
      room: canEnterRoom ? await this.roomView(cls) : null,
      staffAccess: isStaff(viewer),
    };
  }

  /** Төлсөн сурагчийн ангиуд (dashboard / профайлд) */
  async listMine(userId: string) {
    const rows = await this.prisma.onlineClassEnrollment.findMany({
      where: { userId, paymentStatus: PaymentStatus.PAID },
      include: { class: true },
      orderBy: { paidAt: 'desc' },
    });
    return rows.map((e) => ({
      id: e.class.id,
      title: e.class.title,
      classStartsAt: e.class.classStartsAt,
      scheduleText: e.class.scheduleText,
      paidAt: e.paidAt,
      vipEndsAt: e.vipEndsAt,
    }));
  }

  /** QPay invoice үүсгэнэ (идэвхтэй invoice байвал түүнийгээ буцаана) */
  async enroll(classId: string, userId: string, dto: EnrollOnlineClassDto) {
    const cls = await this.prisma.onlineClass.findUnique({ where: { id: classId } });
    if (!cls || !cls.isPublished) throw new NotFoundException('Анги олдсонгүй');

    let enrollment = await this.prisma.onlineClassEnrollment.findUnique({
      where: { classId_userId: { classId, userId } },
    });
    if (enrollment?.paymentStatus === PaymentStatus.PAID) {
      return this.getDetail(classId, { userId, role: 'STUDENT' });
    }

    const now = Date.now();
    if (now < cls.enrollStartsAt.getTime()) throw new BadRequestException('Элсэлт хараахан эхлээгүй байна');
    if (now > cls.enrollEndsAt.getTime()) throw new BadRequestException('Элсэлт хаагдсан байна');

    const seats = (await this.seatCounts([cls.id], userId)).get(cls.id) ?? { paid: 0, held: 0 };
    if (seats.paid + seats.held >= cls.capacity) {
      throw new BadRequestException(
        seats.paid >= cls.capacity
          ? 'Ангийн суудал дүүрсэн байна'
          : 'Суудлууд түр захиалагдсан байна — хэдэн минутын дараа дахин оролдоно уу',
      );
    }

    const phone = dto.phone.trim();
    await this.prisma.user.update({ where: { id: userId }, data: { phone } }).catch(() => undefined);

    // Төлөөгүй invoice хэвээр байвал шинээр үүсгэхгүй (хуучин QR-аар төлсөн ч алдагдахгүй) — суудлыг л сунгана
    if (enrollment?.qpayInvoiceId && enrollment.paymentStatus === PaymentStatus.PENDING) {
      enrollment = await this.prisma.onlineClassEnrollment.update({
        where: { id: enrollment.id },
        data: { payerPhone: phone, invoiceCreatedAt: new Date() },
      });
      return this.getDetail(classId, { userId, role: 'STUDENT' });
    }

    const senderInvoiceNo = `CEO-${now}-${userId.slice(-6)}`;
    const amountMnt = cls.priceMnt;
    const base = {
      amountMnt,
      paymentStatus: PaymentStatus.PENDING,
      senderInvoiceNo,
      payerPhone: phone,
      invoiceCreatedAt: new Date(),
      qpayInvoiceId: null,
      qpayPaymentId: null,
      qrImage: null,
      qrText: null,
      shortUrl: null,
      urlsJson: Prisma.DbNull,
      qpayCheckedAt: null,
    };
    // Invoice үүсэхээс өмнө суудал барина (зэрэг ирсэн хүсэлтүүд давхар суудал авахгүй)
    enrollment = enrollment
      ? await this.prisma.onlineClassEnrollment.update({ where: { id: enrollment.id }, data: base })
      : await this.prisma.onlineClassEnrollment.create({ data: { ...base, classId, userId } });

    try {
      const invoice = await this.qpay.createInvoice({
        senderInvoiceNo,
        amount: amountMnt,
        description: `COLORENGLISH ONLINE ${phone}`,
        callbackUrl: this.qpayCallbackUrl(enrollment.id),
      });
      await this.prisma.onlineClassEnrollment.update({
        where: { id: enrollment.id },
        data: {
          qpayInvoiceId: invoice.invoice_id,
          qrImage: invoice.qr_image ?? null,
          qrText: invoice.qr_text ?? null,
          shortUrl: invoice.qPay_shortUrl ?? null,
          urlsJson: invoice.urls ?? Prisma.DbNull,
        },
      });
      this.logger.log(`Online class ${classId}: invoice ${invoice.invoice_id} for user ${userId} (${amountMnt}₮)`);
    } catch (err) {
      await this.prisma.onlineClassEnrollment.update({
        where: { id: enrollment.id },
        data: { paymentStatus: PaymentStatus.FAILED, invoiceCreatedAt: null },
      });
      throw err;
    }
    return this.getDetail(classId, { userId, role: 'STUDENT' });
  }

  /** Сурагч "Төлбөр шалгах" / polling */
  async check(classId: string, userId: string) {
    const enrollment = await this.prisma.onlineClassEnrollment.findUnique({
      where: { classId_userId: { classId, userId } },
    });
    if (!enrollment) throw new NotFoundException('Төлбөр олдсонгүй');
    const res = await this.checkAndActivate(enrollment.id, 'USER_CHECK');
    const detail = await this.getDetail(classId, { userId, role: 'STUDENT' });
    return { ...detail, activated: res.activated };
  }

  // ───────────── QPay ─────────────

  async checkAndActivate(enrollmentId: string, source: OnlineActivationSource) {
    const row = await this.prisma.onlineClassEnrollment.findUnique({ where: { id: enrollmentId } });
    if (!row) throw new NotFoundException('Төлбөр олдсонгүй');
    if (row.paymentStatus === PaymentStatus.PAID) return { row, activated: false, alreadyPaid: true };
    if (!row.qpayInvoiceId) throw new BadRequestException('QPay invoice үүсээгүй байна');

    const check = await this.qpay.checkInvoice(row.qpayInvoiceId);
    const qpayPaymentId = verifiedPayment(check, row.amountMnt);
    if (!qpayPaymentId) {
      const touched = await this.prisma.onlineClassEnrollment.update({
        where: { id: row.id },
        data: { qpayCheckedAt: new Date() },
      });
      return { row: touched, activated: false, alreadyPaid: false };
    }

    const updated = await this.markPaid(row.id, qpayPaymentId, source, null, row.qpayInvoiceId);
    return { row: updated, activated: updated.paymentStatus === PaymentStatus.PAID, alreadyPaid: false };
  }

  async handleQpayCallback(enrollmentId?: string, invoiceId?: string) {
    let id = enrollmentId;
    if (!id && invoiceId) {
      const found = await this.prisma.onlineClassEnrollment.findFirst({
        where: { qpayInvoiceId: invoiceId },
        select: { id: true },
      });
      id = found?.id;
    }
    if (!id) {
      this.logger.warn('Online class QPay callback without enrollment id');
      return { ok: false };
    }
    try {
      await this.checkAndActivate(id, 'QPAY_CALLBACK');
      return { ok: true };
    } catch (err) {
      this.logger.error(`Online class QPay callback failed for ${id}`, err as Error);
      return { ok: false };
    }
  }

  /** Callback ирээгүй төлбөрийг шалгана */
  async sweep() {
    if (this.sweeping) return;
    this.sweeping = true;
    try {
      if (this.qpay.isConfigured()) await this.sweepPending();

    } catch (err) {
      this.logger.error('Online class sweep failed', err as Error);
    } finally {
      this.sweeping = false;
    }
  }

  private async sweepPending() {
    const now = Date.now();
    const expired = await this.prisma.onlineClassEnrollment.updateMany({
      where: {
        paymentStatus: PaymentStatus.PENDING,
        invoiceCreatedAt: { lt: new Date(now - PENDING_TTL_MS) },
      },
      data: { paymentStatus: PaymentStatus.EXPIRED },
    });
    if (expired.count > 0) this.logger.log(`Online sweep: ${expired.count} invoice(s) expired`);

    const pending = await this.prisma.onlineClassEnrollment.findMany({
      where: {
        paymentStatus: PaymentStatus.PENDING,
        qpayInvoiceId: { not: null },
        OR: [{ qpayCheckedAt: null }, { qpayCheckedAt: { lt: new Date(now - 60_000) } }],
      },
      orderBy: [{ qpayCheckedAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'asc' }],
      take: SWEEP_BATCH,
      select: { id: true },
    });
    let activated = 0;
    for (const p of pending) {
      try {
        const res = await this.checkAndActivate(p.id, 'SWEEP');
        if (res.activated) activated += 1;
      } catch (err) {
        this.logger.warn(`Online sweep: check failed for ${p.id}: ${(err as Error).message}`);
      }
    }
    if (activated > 0) this.logger.log(`Online sweep: ${activated}/${pending.length} enrollment(s) paid`);
  }

  private async refreshVip() {
    if (this.granting) return;
    this.granting = true;
    try {
      await this.grantDueVip();
    } catch (err) {
      this.logger.error('Class VIP refresh failed', err as Error);
    } finally {
      this.granting = false;
    }
  }

  private async grantDueVip() {
    const due = await this.prisma.onlineClassEnrollment.findMany({
      where: {
        paymentStatus: PaymentStatus.PAID,
        vipGrantedAt: null,
        class: { classStartsAt: { lte: new Date() }, vipDays: { gt: 0 } },
      },
      take: 200,
      select: { id: true },
    });
    for (const e of due) {
      await this.grantVip(e.id).catch((err) =>
        this.logger.warn(`Online VIP grant failed for ${e.id}: ${(err as Error).message}`),
      );
    }
  }

  private async markPaid(
    id: string,
    qpayPaymentId: string | null,
    source: OnlineActivationSource,
    adminNote: string | null = null,
    invoiceId?: string,
  ) {
    const now = new Date();
    // PENDING/EXPIRED/FAILED → PAID нэг л удаа (callback, sweep зэрэг давхцахад)
    const res = await this.prisma.onlineClassEnrollment.updateMany({
      where: { id, paymentStatus: { not: PaymentStatus.PAID }, ...(invoiceId ? { qpayInvoiceId: invoiceId } : {}) },
      data: {
        paymentStatus: PaymentStatus.PAID,
        paidAt: now,
        qpayPaymentId,
        activationSource: source,
        qpayCheckedAt: now,
        ...(adminNote ? { adminNote } : {}),
      },
    });
    if (res.count > 0) this.logger.log(`Online enrollment ${id} paid via ${source}, qpay=${qpayPaymentId ?? '-'}`);
    // Хичээл аль хэдийн эхэлсэн бол VIP-ийг шууд олгоно
    await this.grantVip(id).catch((err) => this.logger.warn(`VIP grant after payment failed for ${id}: ${(err as Error).message}`));
    return this.prisma.onlineClassEnrollment.findUniqueOrThrow({ where: { id } });
  }

  /**
   * Хичээл эхэлсэн, төлсөн сурагчид VIP олгоно (нэг удаа).
   * VIP цонх = [classStartsAt, classStartsAt + vipDays). Хожуу төлсөн бол үлдсэн хоногийг л өгнө.
   * Аль хэдийн VIP бол дуусах хугацааг нь үлдсэн хоногоор сунгана.
   */
  async grantVip(enrollmentId: string) {
    await this.prisma.$transaction(async (tx) => {
      const e = await tx.onlineClassEnrollment.findUnique({
        where: { id: enrollmentId },
        include: { class: true },
      });
      if (!e || e.paymentStatus !== PaymentStatus.PAID || e.vipGrantedAt) return;
      const cls = e.class;
      const now = new Date();
      if (cls.vipDays <= 0 || cls.classStartsAt.getTime() > now.getTime()) return;

      // Давхар олгохоос сэргийлж эхлээд "олгосон" гэж тэмдэглэнэ
      const claimed = await tx.onlineClassEnrollment.updateMany({
        where: { id: e.id, paymentStatus: PaymentStatus.PAID, vipGrantedAt: null },
        data: { vipGrantedAt: now },
      });
      if (claimed.count === 0) return;

      const windowEnd = cls.classStartsAt.getTime() + cls.vipDays * DAY_MS;
      const remainingMs = windowEnd - now.getTime();
      if (remainingMs <= 0) {
        await tx.onlineClassEnrollment.update({ where: { id: e.id }, data: { vipEndsAt: new Date(windowEnd) } });
        return;
      }

      const sub = await tx.subscription.findUnique({ where: { userId: e.userId } });
      const subIsPro =
        !!sub &&
        sub.plan !== 'FREE' &&
        (sub.status === SubscriptionStatus.ACTIVE || sub.status === SubscriptionStatus.TRIAL) &&
        (!sub.expiresAt || sub.expiresAt.getTime() > now.getTime());

      if (subIsPro && !sub!.expiresAt) {
        // Хугацаагүй VIP — сунгах шаардлагагүй
        await tx.onlineClassEnrollment.update({ where: { id: e.id }, data: { vipEndsAt: null } });
        return;
      }

      const base = subIsPro ? sub!.expiresAt!.getTime() : now.getTime();
      const ends = new Date(base + remainingMs);
      await tx.subscription.upsert({
        where: { userId: e.userId },
        create: {
          userId: e.userId,
          plan: ONLINE_CLASS_PLAN,
          status: SubscriptionStatus.ACTIVE,
          startedAt: now,
          expiresAt: ends,
          autoRenew: false,
        },
        update: subIsPro
          ? { expiresAt: ends }
          : { plan: ONLINE_CLASS_PLAN, status: SubscriptionStatus.ACTIVE, startedAt: now, expiresAt: ends },
      });
      await tx.onlineClassEnrollment.update({ where: { id: e.id }, data: { vipEndsAt: ends } });
      this.logger.log(`Online class VIP granted: enrollment ${e.id}, user ${e.userId}, until ${ends.toISOString()}`);
    });
  }

  // ───────────── Админ ─────────────

  async adminList() {
    const classes = await this.prisma.onlineClass.findMany({ orderBy: { classStartsAt: 'desc' } });
    const ids = classes.map((c) => c.id);
    const [seats, revenue, postCounts] = await Promise.all([
      this.seatCounts(ids),
      this.prisma.onlineClassEnrollment.groupBy({
        by: ['classId'],
        where: { classId: { in: ids }, paymentStatus: PaymentStatus.PAID },
        _sum: { amountMnt: true },
      }),
      this.prisma.onlineClassPost.groupBy({ by: ['classId'], where: { classId: { in: ids } }, _count: { _all: true } }),
    ]);
    const revenueMap = new Map(revenue.map((r) => [r.classId, r._sum.amountMnt ?? 0]));
    const postMap = new Map(postCounts.map((r) => [r.classId, r._count._all]));
    return classes.map((c) => ({
      ...this.adminClass(c),
      ...this.publicClass(c, seats.get(c.id)),
      revenueMnt: revenueMap.get(c.id) ?? 0,
      postCount: postMap.get(c.id) ?? 0,
    }));
  }

  async adminGet(id: string) {
    const cls = await this.prisma.onlineClass.findUnique({ where: { id } });
    if (!cls) throw new NotFoundException('Анги олдсонгүй');
    const [seats, enrollments] = await Promise.all([
      this.seatCounts([id]),
      this.prisma.onlineClassEnrollment.findMany({
        where: { classId: id },
        orderBy: [{ paidAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        include: { user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } } },
      }),
    ]);
    return {
      ...this.adminClass(cls),
      ...this.publicClass(cls, seats.get(id)),
      qpayReady: this.qpay.isConfigured(),
      room: await this.roomView(cls),
      enrollments: enrollments.map((e) => ({
        id: e.id,
        status: e.paymentStatus,
        amountMnt: e.amountMnt,
        senderInvoiceNo: e.senderInvoiceNo,
        qpayInvoiceId: e.qpayInvoiceId,
        payerPhone: e.payerPhone,
        invoiceCreatedAt: e.invoiceCreatedAt,
        paidAt: e.paidAt,
        activationSource: e.activationSource,
        adminNote: e.adminNote,
        vipGrantedAt: e.vipGrantedAt,
        vipEndsAt: e.vipEndsAt,
        createdAt: e.createdAt,
        user: {
          id: e.user.id,
          email: e.user.email,
          phone: e.user.phone,
          displayName: displayName(e.user),
        },
      })),
    };
  }

  async adminCreate(dto: CreateOnlineClassDto) {
    const data = this.classData(dto);
    this.assertDates(data.enrollStartsAt!, data.enrollEndsAt!);
    const created = await this.prisma.onlineClass.create({
      data: data as Prisma.OnlineClassCreateInput,
    });
    return this.adminGet(created.id);
  }

  async adminUpdate(id: string, dto: UpdateOnlineClassDto) {
    const existing = await this.prisma.onlineClass.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Анги олдсонгүй');
    const data = this.classData(dto);
    this.assertDates(data.enrollStartsAt ?? existing.enrollStartsAt, data.enrollEndsAt ?? existing.enrollEndsAt);
    await this.prisma.onlineClass.update({ where: { id }, data });
    if (data.coverUrl !== undefined && data.coverUrl !== existing.coverUrl) await this.cleanupCover(existing.coverUrl);
    return this.adminGet(id);
  }

  async adminDelete(id: string) {
    const existing = await this.prisma.onlineClass.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Анги олдсонгүй');
    const paid = await this.prisma.onlineClassEnrollment.count({
      where: { classId: id, paymentStatus: PaymentStatus.PAID },
    });
    if (paid > 0) {
      throw new BadRequestException('Төлбөр төлсөн сурагчтай ангийг устгах боломжгүй — нийтлэхээ болиулж нууна уу');
    }
    await this.prisma.onlineClass.delete({ where: { id } });
    await this.cleanupCover(existing.coverUrl);
    return { id, deleted: true };
  }

  /** Солигдсон эсвэл анги нь устсан зургийг дискнээс арилгана. Алдаа нь үндсэн үйлдлийг унагахгүй. */
  private async cleanupCover(url: string | null) {
    if (!onlineCoverPath(url)) return;
    try {
      const stillUsed = await this.prisma.onlineClass.count({ where: { coverUrl: url } });
      if (stillUsed === 0) await removeOnlineCoverFile(url);
    } catch (err) {
      this.logger.warn(`Online cover cleanup failed for ${url}: ${(err as Error).message}`);
    }
  }

  async adminCreatePost(classId: string, authorId: string, dto: OnlineClassPostDto) {
    const cls = await this.prisma.onlineClass.findUnique({ where: { id: classId }, select: { id: true } });
    if (!cls) throw new NotFoundException('Анги олдсонгүй');
    const post = await this.prisma.onlineClassPost.create({
      data: {
        classId,
        authorId,
        title: emptyToNull(dto.title) ?? null,
        body: dto.body.trim(),
        linkUrl: emptyToNull(dto.linkUrl) ?? null,
        isPinned: dto.isPinned ?? false,
      },
      include: { author: { select: { email: true, firstName: true, lastName: true } } },
    });
    return this.postView(post);
  }

  async adminUpdatePost(classId: string, postId: string, dto: OnlineClassPostDto) {
    const existing = await this.prisma.onlineClassPost.findFirst({ where: { id: postId, classId } });
    if (!existing) throw new NotFoundException('Мэдээлэл олдсонгүй');
    const post = await this.prisma.onlineClassPost.update({
      where: { id: postId },
      data: {
        title: emptyToNull(dto.title) ?? null,
        body: dto.body.trim(),
        linkUrl: emptyToNull(dto.linkUrl) ?? null,
        ...(dto.isPinned !== undefined ? { isPinned: dto.isPinned } : {}),
      },
      include: { author: { select: { email: true, firstName: true, lastName: true } } },
    });
    return this.postView(post);
  }

  async adminDeletePost(classId: string, postId: string) {
    const res = await this.prisma.onlineClassPost.deleteMany({ where: { id: postId, classId } });
    if (res.count === 0) throw new NotFoundException('Мэдээлэл олдсонгүй');
    return { id: postId, deleted: true };
  }

  async adminRecheck(enrollmentId: string) {
    const res = await this.checkAndActivate(enrollmentId, 'ADMIN_RECHECK');
    return { id: res.row.id, status: res.row.paymentStatus, activated: res.activated, alreadyPaid: res.alreadyPaid };
  }

  /** Банкны хуулгаар баталгаажсан төлбөрийг гараар PAID болгоно */
  async adminConfirm(enrollmentId: string, dto: AdminConfirmEnrollmentDto) {
    const row = await this.prisma.onlineClassEnrollment.findUnique({ where: { id: enrollmentId } });
    if (!row) throw new NotFoundException('Төлбөр олдсонгүй');
    if (row.paymentStatus === PaymentStatus.PAID) {
      return { id: row.id, status: row.paymentStatus, activated: false, alreadyPaid: true };
    }
    const updated = await this.markPaid(row.id, row.qpayPaymentId, 'ADMIN_MANUAL', dto.note?.trim() || null);
    return { id: updated.id, status: updated.paymentStatus, activated: true, alreadyPaid: false };
  }

  // ───────────── Туслах ─────────────

  /** Ангийн төлсөн + түр барьсан суудлын тоо (excludeUserId-ийн өөрийнх нь барилтыг тооцохгүй) */
  private async seatCounts(classIds: string[], excludeUserId?: string) {
    const out = new Map<string, { paid: number; held: number }>();
    if (classIds.length === 0) return out;
    const [paid, held] = await Promise.all([
      this.prisma.onlineClassEnrollment.groupBy({
        by: ['classId'],
        where: { classId: { in: classIds }, paymentStatus: PaymentStatus.PAID },
        _count: { _all: true },
      }),
      this.prisma.onlineClassEnrollment.groupBy({
        by: ['classId'],
        where: {
          classId: { in: classIds },
          paymentStatus: PaymentStatus.PENDING,
          invoiceCreatedAt: { gt: new Date(Date.now() - SEAT_HOLD_MS) },
          ...(excludeUserId ? { userId: { not: excludeUserId } } : {}),
        },
        _count: { _all: true },
      }),
    ]);
    for (const id of classIds) out.set(id, { paid: 0, held: 0 });
    for (const r of paid) out.get(r.classId)!.paid = r._count._all;
    for (const r of held) out.get(r.classId)!.held = r._count._all;
    return out;
  }

  private enrollState(cls: OnlineClass, seats: { paid: number; held: number } | undefined): EnrollState {
    const now = Date.now();
    if (now < cls.enrollStartsAt.getTime()) return 'UPCOMING';
    if (now > cls.enrollEndsAt.getTime()) return 'CLOSED';
    if ((seats?.paid ?? 0) >= cls.capacity) return 'FULL';
    return 'OPEN';
  }

  private publicClass(cls: OnlineClass, seats: { paid: number; held: number } | undefined) {
    const paid = seats?.paid ?? 0;
    return {
      id: cls.id,
      title: cls.title,
      description: cls.description,
      teacherName: cls.teacherName,
      coverUrl: cls.coverUrl,
      scheduleText: cls.scheduleText,
      priceMnt: cls.priceMnt,
      capacity: cls.capacity,
      enrolledCount: paid,
      seatsLeft: Math.max(0, cls.capacity - paid),
      enrollStartsAt: cls.enrollStartsAt,
      enrollEndsAt: cls.enrollEndsAt,
      classStartsAt: cls.classStartsAt,
      vipDays: cls.vipDays,
      enrollState: this.enrollState(cls, seats),
    };
  }

  private adminClass(cls: OnlineClass) {
    return {
      meetingUrl: cls.meetingUrl,
      isPublished: cls.isPublished,
      createdAt: cls.createdAt,
      updatedAt: cls.updatedAt,
    };
  }

  private enrollmentView(e: OnlineClassEnrollment) {
    const paid = e.paymentStatus === PaymentStatus.PAID;
    return {
      status: e.paymentStatus,
      amountMnt: e.amountMnt,
      hasInvoice: Boolean(e.qpayInvoiceId),
      senderInvoiceNo: e.senderInvoiceNo,
      payerPhone: e.payerPhone,
      paidAt: e.paidAt,
      qrImage: paid ? null : e.qrImage,
      qrText: paid ? null : e.qrText,
      shortUrl: paid ? null : e.shortUrl,
      urls: paid ? [] : parseBankUrls(e.urlsJson),
      vipGrantedAt: e.vipGrantedAt,
      vipEndsAt: e.vipEndsAt,
    };
  }

  private async roomView(cls: OnlineClass) {
    const posts = await this.prisma.onlineClassPost.findMany({
      where: { classId: cls.id },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      include: { author: { select: { email: true, firstName: true, lastName: true } } },
    });
    return { meetingUrl: cls.meetingUrl, posts: posts.map((p) => this.postView(p)) };
  }

  private postView(
    p: Prisma.OnlineClassPostGetPayload<{ include: { author: { select: { email: true; firstName: true; lastName: true } } } }>,
  ) {
    return {
      id: p.id,
      title: p.title,
      body: p.body,
      linkUrl: p.linkUrl,
      isPinned: p.isPinned,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      authorName: p.author ? displayName(p.author) : null,
    };
  }

  private classData(dto: CreateOnlineClassDto | UpdateOnlineClassDto): Prisma.OnlineClassUpdateInput & {
    enrollStartsAt?: Date;
    enrollEndsAt?: Date;
  } {
    const date = (v: string | undefined) => (v === undefined ? undefined : new Date(v));
    const data = {
      title: dto.title?.trim(),
      description: emptyToNull(dto.description),
      teacherName: emptyToNull(dto.teacherName),
      coverUrl: emptyToNull(dto.coverUrl),
      scheduleText: emptyToNull(dto.scheduleText),
      priceMnt: dto.priceMnt,
      capacity: dto.capacity,
      enrollStartsAt: date(dto.enrollStartsAt),
      enrollEndsAt: date(dto.enrollEndsAt),
      classStartsAt: date(dto.classStartsAt),
      vipDays: dto.vipDays,
      meetingUrl: emptyToNull(dto.meetingUrl),
      isPublished: dto.isPublished,
    };
    return Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) as typeof data;
  }

  private assertDates(enrollStartsAt: Date, enrollEndsAt: Date) {
    if (enrollEndsAt.getTime() <= enrollStartsAt.getTime()) {
      throw new BadRequestException('Элсэлт хаагдах хугацаа эхлэх хугацаанаас хойш байх ёстой');
    }
  }

  private publicApiBase() {
    const raw =
      this.config.get<string>('BACKEND_PUBLIC_URL') || `http://localhost:${this.config.get('PORT') ?? 8080}`;
    return raw.trim().replace(/\/+$/, '').replace(/\/api$/i, '');
  }

  private qpayCallbackUrl(enrollmentId: string) {
    return `${this.publicApiBase()}/api/online-classes/qpay-callback?enrollment_id=${enrollmentId}`;
  }
}
