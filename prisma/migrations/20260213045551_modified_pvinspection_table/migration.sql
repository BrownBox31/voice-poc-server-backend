/*
  Warnings:

  - You are about to drop the column `inspectionId` on the `PVInspection` table. All the data in the column will be lost.
  - You are about to drop the column `workstationId` on the `PVInspection` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[vinNumber]` on the table `PVInspection` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `vinNumber` to the `PVInspection` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "PVInspection" DROP CONSTRAINT "PVInspection_inspectionId_fkey";

-- DropForeignKey
ALTER TABLE "PVInspection" DROP CONSTRAINT "PVInspection_workstationId_fkey";

-- AlterTable
ALTER TABLE "PVInspection" DROP COLUMN "inspectionId",
DROP COLUMN "workstationId",
ADD COLUMN     "vinNumber" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "PVInspection_vinNumber_key" ON "PVInspection"("vinNumber");
