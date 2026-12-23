-- Online анги — анги, элсэлт (QPay төлбөр + VIP), өрөөний мэдээлэл
-- (DB-г db push-оор үүсгэсэн орчинд давхар ажиллуулж болохоор idempotent)

-- CreateTable
CREATE TABLE IF NOT EXISTS "online_classes" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "teacherName" TEXT,
    "coverUrl" TEXT,
    "scheduleText" TEXT,
    "priceMnt" INTEGER NOT NULL,
    "capacity" INTEGER NOT NULL,
    "enrollStartsAt" TIMESTAMP(3) NOT NULL,
    "enrollEndsAt" TIMESTAMP(3) NOT NULL,
    "classStartsAt" TIMESTAMP(3) NOT NULL,
    "vipDays" INTEGER NOT NULL DEFAULT 30,
    "meetingUrl" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "online_classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "online_class_enrollments" (
    "id" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amountMnt" INTEGER NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "senderInvoiceNo" TEXT,
    "qpayInvoiceId" TEXT,
    "qpayPaymentId" TEXT,
    "qrImage" TEXT,
    "qrText" TEXT,
    "shortUrl" TEXT,
    "urlsJson" JSONB,
    "payerPhone" TEXT,
    "invoiceCreatedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "activationSource" TEXT,
    "qpayCheckedAt" TIMESTAMP(3),
    "adminNote" TEXT,
    "vipGrantedAt" TIMESTAMP(3),
    "vipEndsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "online_class_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "online_class_posts" (
    "id" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "authorId" TEXT,
    "title" TEXT,
    "body" TEXT NOT NULL,
    "linkUrl" TEXT,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "online_class_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "online_classes_isPublished_classStartsAt_idx" ON "online_classes"("isPublished", "classStartsAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "online_class_enrollments_senderInvoiceNo_key" ON "online_class_enrollments"("senderInvoiceNo");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "online_class_enrollments_paymentStatus_createdAt_idx" ON "online_class_enrollments"("paymentStatus", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "online_class_enrollments_qpayInvoiceId_idx" ON "online_class_enrollments"("qpayInvoiceId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "online_class_enrollments_userId_idx" ON "online_class_enrollments"("userId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "online_class_enrollments_classId_userId_key" ON "online_class_enrollments"("classId", "userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "online_class_posts_classId_createdAt_idx" ON "online_class_posts"("classId", "createdAt");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "online_class_enrollments" ADD CONSTRAINT "online_class_enrollments_classId_fkey" FOREIGN KEY ("classId") REFERENCES "online_classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "online_class_enrollments" ADD CONSTRAINT "online_class_enrollments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "online_class_posts" ADD CONSTRAINT "online_class_posts_classId_fkey" FOREIGN KEY ("classId") REFERENCES "online_classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "online_class_posts" ADD CONSTRAINT "online_class_posts_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

