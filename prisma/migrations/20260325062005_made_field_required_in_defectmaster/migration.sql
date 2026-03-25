/*
  Warnings:

  - Made the column `isDeleted` on table `DefectMaster` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "DefectMaster" ALTER COLUMN "isDeleted" SET NOT NULL;
