-- AlterTable
ALTER TABLE "DefectMaster" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mispronouncedWords" TEXT[];
