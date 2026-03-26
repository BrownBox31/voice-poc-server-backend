/*
  Warnings:

  - Made the column `station_name` on table `Workstation` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Workstation" ALTER COLUMN "station_name" SET NOT NULL;
