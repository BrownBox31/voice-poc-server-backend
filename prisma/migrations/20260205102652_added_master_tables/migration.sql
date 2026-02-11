-- CreateTable
CREATE TABLE "ReworkStationMaster" (
    "id" SERIAL NOT NULL,
    "reworkStationName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "ReworkStationMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DefectMaster" (
    "id" SERIAL NOT NULL,
    "defectName" TEXT NOT NULL,
    "reworkStationId" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "DefectMaster_pkey" PRIMARY KEY ("id")
);
