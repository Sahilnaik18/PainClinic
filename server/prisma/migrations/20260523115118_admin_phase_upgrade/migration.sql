-- AlterTable
ALTER TABLE "Patient" ADD COLUMN     "diagnosisNotes" TEXT,
ADD COLUMN     "painAreas" JSONB,
ADD COLUMN     "precautions" TEXT,
ADD COLUMN     "sessionNotes" TEXT,
ADD COLUMN     "treatmentPlan" TEXT;

-- CreateTable
CREATE TABLE "AppointmentActivity" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "message" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppointmentActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AppointmentActivity_appointmentId_createdAt_idx" ON "AppointmentActivity"("appointmentId", "createdAt");

-- AddForeignKey
ALTER TABLE "AppointmentActivity" ADD CONSTRAINT "AppointmentActivity_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppointmentActivity" ADD CONSTRAINT "AppointmentActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
