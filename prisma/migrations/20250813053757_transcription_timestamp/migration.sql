-- AlterEnum
ALTER TYPE "public"."InspectionResult" ADD VALUE 'UNDER_PROGRESS';

-- AlterTable
ALTER TABLE "public"."InspectionResolutionComments" ADD COLUMN     "endTime" DOUBLE PRECISION,
ADD COLUMN     "startTime" DOUBLE PRECISION;
