CREATE TABLE "esh_papers" (
  "year" INTEGER NOT NULL,
  "variant" TEXT NOT NULL CHECK ("variant" IN ('A','B','C','D')),
  "source" TEXT NOT NULL,
  "keySource" TEXT NOT NULL,
  "rightsRef" TEXT NOT NULL,
  "questions" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("year","variant")
);
