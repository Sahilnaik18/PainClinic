-- CreateTable
CREATE TABLE "ClinicSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "sundayClosed" BOOLEAN NOT NULL DEFAULT true,
    "openingTime" TEXT NOT NULL DEFAULT '08:00',
    "closingTime" TEXT NOT NULL DEFAULT '14:00',
    "weeklyClosedDays" JSONB,
    "recurringBreaks" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClinicSetting_pkey" PRIMARY KEY ("id")
);
