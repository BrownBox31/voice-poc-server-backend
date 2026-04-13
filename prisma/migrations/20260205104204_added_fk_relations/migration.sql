-- AlterTable
ALTER TABLE "InspectionIssueResolution" ADD COLUMN     "confidenceScore" DOUBLE PRECISION DEFAULT 0.0,
ADD COLUMN     "defectId" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "reworkStationId" INTEGER NOT NULL DEFAULT 1;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_reworkStationId_fkey" FOREIGN KEY ("reworkStationId") REFERENCES "ReworkStationMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_defectId_fkey" FOREIGN KEY ("defectId") REFERENCES "DefectMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefectMaster" ADD CONSTRAINT "DefectMaster_reworkStationId_fkey" FOREIGN KEY ("reworkStationId") REFERENCES "ReworkStationMaster"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
