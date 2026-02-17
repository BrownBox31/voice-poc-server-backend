-- CreateTable
CREATE TABLE "PVInspection" (
    "id" SERIAL NOT NULL,
    "engineNumber" TEXT NOT NULL,
    "material" TEXT NOT NULL,
    "smoke" DOUBLE PRECISION NOT NULL,
    "hcPpm" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,
    "inspectionId" INTEGER NOT NULL,
    "workstationId" INTEGER NOT NULL,

    CONSTRAINT "PVInspection_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PVInspection" ADD CONSTRAINT "PVInspection_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PVInspection" ADD CONSTRAINT "PVInspection_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PVInspection" ADD CONSTRAINT "PVInspection_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "Inspection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PVInspection" ADD CONSTRAINT "PVInspection_workstationId_fkey" FOREIGN KEY ("workstationId") REFERENCES "Workstation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
