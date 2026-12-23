-- AlterTable
ALTER TABLE "Event" ADD COLUMN "googleCalendarEventId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Event_googleCalendarEventId_key" ON "Event"("googleCalendarEventId");
