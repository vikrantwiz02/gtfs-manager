-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GtfsFeed" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "userId" TEXT NOT NULL,
    "uploadDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastValidated" TIMESTAMP(3),
    "validationScore" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "fileSize" INTEGER,

    CONSTRAINT "GtfsFeed_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ValidationResult" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "file" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "line" INTEGER,
    "field" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ValidationResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agency" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "lang" TEXT,
    "phone" TEXT,
    "fareUrl" TEXT,
    "email" TEXT,

    CONSTRAINT "Agency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Stop" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "stopId" TEXT NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "lat" DOUBLE PRECISION NOT NULL,
    "lon" DOUBLE PRECISION NOT NULL,
    "zoneId" TEXT,
    "url" TEXT,
    "locationType" INTEGER NOT NULL DEFAULT 0,
    "parentStation" TEXT,
    "timezone" TEXT,
    "wheelchairBoarding" INTEGER,
    "levelId" TEXT,
    "platformCode" TEXT,

    CONSTRAINT "Stop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Route" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "agencyId" TEXT,
    "shortName" TEXT,
    "longName" TEXT,
    "description" TEXT,
    "type" INTEGER NOT NULL,
    "url" TEXT,
    "color" TEXT,
    "textColor" TEXT,
    "sortOrder" INTEGER,

    CONSTRAINT "Route_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trip" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "headsign" TEXT,
    "shortName" TEXT,
    "directionId" INTEGER,
    "blockId" TEXT,
    "shapeId" TEXT,
    "wheelchairAccessible" INTEGER,
    "bikesAllowed" INTEGER,

    CONSTRAINT "Trip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StopTime" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "arrivalTime" TEXT,
    "departureTime" TEXT,
    "stopId" TEXT NOT NULL,
    "stopSequence" INTEGER NOT NULL,
    "stopHeadsign" TEXT,
    "pickupType" INTEGER NOT NULL DEFAULT 0,
    "dropOffType" INTEGER NOT NULL DEFAULT 0,
    "shapeDistTraveled" DOUBLE PRECISION,
    "timepoint" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "StopTime_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Calendar" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "monday" BOOLEAN NOT NULL,
    "tuesday" BOOLEAN NOT NULL,
    "wednesday" BOOLEAN NOT NULL,
    "thursday" BOOLEAN NOT NULL,
    "friday" BOOLEAN NOT NULL,
    "saturday" BOOLEAN NOT NULL,
    "sunday" BOOLEAN NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Calendar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalendarDate" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "exceptionType" INTEGER NOT NULL,

    CONSTRAINT "CalendarDate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shape" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "shapeId" TEXT NOT NULL,
    "shapePtLat" DOUBLE PRECISION NOT NULL,
    "shapePtLon" DOUBLE PRECISION NOT NULL,
    "shapePtSequence" INTEGER NOT NULL,
    "shapeDistTraveled" DOUBLE PRECISION,

    CONSTRAINT "Shape_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Frequency" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "headwaySecs" INTEGER NOT NULL,
    "exactTimes" INTEGER,

    CONSTRAINT "Frequency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transfer" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "fromStopId" TEXT NOT NULL,
    "toStopId" TEXT NOT NULL,
    "transferType" INTEGER NOT NULL,
    "minTransferTime" INTEGER,

    CONSTRAINT "Transfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedInfo" (
    "id" TEXT NOT NULL,
    "feedId" TEXT NOT NULL,
    "publisherName" TEXT NOT NULL,
    "publisherUrl" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "version" TEXT,
    "contactEmail" TEXT,
    "contactUrl" TEXT,

    CONSTRAINT "FeedInfo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "GtfsFeed_userId_idx" ON "GtfsFeed"("userId");

-- CreateIndex
CREATE INDEX "ValidationResult_feedId_idx" ON "ValidationResult"("feedId");

-- CreateIndex
CREATE UNIQUE INDEX "Agency_feedId_agencyId_key" ON "Agency"("feedId", "agencyId");

-- CreateIndex
CREATE INDEX "Agency_feedId_idx" ON "Agency"("feedId");

-- CreateIndex
CREATE UNIQUE INDEX "Stop_feedId_stopId_key" ON "Stop"("feedId", "stopId");

-- CreateIndex
CREATE INDEX "Stop_feedId_idx" ON "Stop"("feedId");

-- CreateIndex
CREATE INDEX "Stop_parentStation_idx" ON "Stop"("parentStation");

-- CreateIndex
CREATE UNIQUE INDEX "Route_feedId_routeId_key" ON "Route"("feedId", "routeId");

-- CreateIndex
CREATE INDEX "Route_feedId_idx" ON "Route"("feedId");

-- CreateIndex
CREATE INDEX "Route_agencyId_idx" ON "Route"("agencyId");

-- CreateIndex
CREATE UNIQUE INDEX "Trip_feedId_tripId_key" ON "Trip"("feedId", "tripId");

-- CreateIndex
CREATE INDEX "Trip_feedId_idx" ON "Trip"("feedId");

-- CreateIndex
CREATE INDEX "Trip_routeId_idx" ON "Trip"("routeId");

-- CreateIndex
CREATE INDEX "Trip_serviceId_idx" ON "Trip"("serviceId");

-- CreateIndex
CREATE INDEX "Trip_shapeId_idx" ON "Trip"("shapeId");

-- CreateIndex
CREATE INDEX "StopTime_feedId_idx" ON "StopTime"("feedId");

-- CreateIndex
CREATE INDEX "StopTime_tripId_idx" ON "StopTime"("tripId");

-- CreateIndex
CREATE INDEX "StopTime_stopId_idx" ON "StopTime"("stopId");

-- CreateIndex
CREATE UNIQUE INDEX "Calendar_feedId_serviceId_key" ON "Calendar"("feedId", "serviceId");

-- CreateIndex
CREATE INDEX "Calendar_feedId_idx" ON "Calendar"("feedId");

-- CreateIndex
CREATE UNIQUE INDEX "CalendarDate_feedId_serviceId_date_key" ON "CalendarDate"("feedId", "serviceId", "date");

-- CreateIndex
CREATE INDEX "CalendarDate_feedId_idx" ON "CalendarDate"("feedId");

-- CreateIndex
CREATE INDEX "CalendarDate_serviceId_idx" ON "CalendarDate"("serviceId");

-- CreateIndex
CREATE INDEX "Shape_feedId_idx" ON "Shape"("feedId");

-- CreateIndex
CREATE INDEX "Shape_shapeId_idx" ON "Shape"("shapeId");

-- CreateIndex
CREATE INDEX "Frequency_feedId_idx" ON "Frequency"("feedId");

-- CreateIndex
CREATE INDEX "Frequency_tripId_idx" ON "Frequency"("tripId");

-- CreateIndex
CREATE INDEX "Transfer_feedId_idx" ON "Transfer"("feedId");

-- CreateIndex
CREATE INDEX "Transfer_fromStopId_idx" ON "Transfer"("fromStopId");

-- CreateIndex
CREATE INDEX "Transfer_toStopId_idx" ON "Transfer"("toStopId");

-- CreateIndex
CREATE UNIQUE INDEX "FeedInfo_feedId_key" ON "FeedInfo"("feedId");

-- AddForeignKey
ALTER TABLE "GtfsFeed" ADD CONSTRAINT "GtfsFeed_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ValidationResult" ADD CONSTRAINT "ValidationResult_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agency" ADD CONSTRAINT "Agency_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stop" ADD CONSTRAINT "Stop_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Route" ADD CONSTRAINT "Route_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Route" ADD CONSTRAINT "Route_feedId_agencyId_fkey" FOREIGN KEY ("feedId", "agencyId") REFERENCES "Agency"("feedId", "agencyId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_feedId_routeId_fkey" FOREIGN KEY ("feedId", "routeId") REFERENCES "Route"("feedId", "routeId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StopTime" ADD CONSTRAINT "StopTime_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StopTime" ADD CONSTRAINT "StopTime_feedId_tripId_fkey" FOREIGN KEY ("feedId", "tripId") REFERENCES "Trip"("feedId", "tripId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StopTime" ADD CONSTRAINT "StopTime_feedId_stopId_fkey" FOREIGN KEY ("feedId", "stopId") REFERENCES "Stop"("feedId", "stopId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Calendar" ADD CONSTRAINT "Calendar_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarDate" ADD CONSTRAINT "CalendarDate_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shape" ADD CONSTRAINT "Shape_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Frequency" ADD CONSTRAINT "Frequency_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Frequency" ADD CONSTRAINT "Frequency_feedId_tripId_fkey" FOREIGN KEY ("feedId", "tripId") REFERENCES "Trip"("feedId", "tripId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_feedId_fromStopId_fkey" FOREIGN KEY ("feedId", "fromStopId") REFERENCES "Stop"("feedId", "stopId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_feedId_toStopId_fkey" FOREIGN KEY ("feedId", "toStopId") REFERENCES "Stop"("feedId", "stopId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedInfo" ADD CONSTRAINT "FeedInfo_feedId_fkey" FOREIGN KEY ("feedId") REFERENCES "GtfsFeed"("id") ON DELETE CASCADE ON UPDATE CASCADE;
