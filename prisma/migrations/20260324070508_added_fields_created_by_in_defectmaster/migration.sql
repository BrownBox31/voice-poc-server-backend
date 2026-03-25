-- AlterTable
ALTER TABLE "DefectMaster" ADD COLUMN     "createdBy" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "deletedBy" INTEGER,
ADD COLUMN     "updatedBy" INTEGER;

-- AddForeignKey
ALTER TABLE "DefectMaster" ADD CONSTRAINT "DefectMaster_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefectMaster" ADD CONSTRAINT "DefectMaster_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefectMaster" ADD CONSTRAINT "DefectMaster_deletedBy_fkey" FOREIGN KEY ("deletedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
