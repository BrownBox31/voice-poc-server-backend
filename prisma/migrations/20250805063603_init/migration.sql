-- CreateEnum
CREATE TYPE "public"."ViewDirection" AS ENUM ('LEFT', 'RIGHT', 'TOP', 'BOTTOM', 'FRONT', 'BACK', 'ALL');

-- CreateEnum
CREATE TYPE "public"."InspectionResult" AS ENUM ('PASS', 'FAIL', 'null');

-- CreateEnum
CREATE TYPE "public"."InspectionIssueStatus" AS ENUM ('OPEN', 'CLOSED', 'ONGOING');

-- CreateEnum
CREATE TYPE "public"."CommentType" AS ENUM ('INSPECTION_COMMENT', 'GENERATED_INSPECTION_COMMENT', 'RESOLUTION_COMMENT', 'GENERATED_RESOLUTION_COMMENT', 'null');

-- CreateEnum
CREATE TYPE "public"."ImageType" AS ENUM ('INSPECTIONISSUE', 'RESOLUTION', 'null');

-- CreateEnum
CREATE TYPE "public"."worklineStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'UNDEFINED');

-- CreateEnum
CREATE TYPE "public"."workstationStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'UNDEFINED');

-- CreateTable
CREATE TABLE "public"."Checklist" (
    "id" SERIAL NOT NULL,
    "item_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "model" INTEGER NOT NULL,
    "view" "public"."ViewDirection" NOT NULL DEFAULT 'ALL',
    "parentId" INTEGER,
    "isParent" BOOLEAN NOT NULL DEFAULT false,
    "group" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,
    "checklistId" INTEGER,
    "xCord" DOUBLE PRECISION DEFAULT 0,
    "yCord" DOUBLE PRECISION DEFAULT 0,

    CONSTRAINT "Checklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Inspection" (
    "id" SERIAL NOT NULL,
    "vin" TEXT NOT NULL,
    "checklistItem" INTEGER NOT NULL,
    "result" "public"."InspectionResult" NOT NULL DEFAULT 'null',
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,
    "workstationId" INTEGER NOT NULL,
    "userId" INTEGER,

    CONSTRAINT "Inspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."InspectionIssueResolutionTrail" (
    "id" SERIAL NOT NULL,
    "inspectionIssueId" INTEGER NOT NULL,
    "description" TEXT,
    "createdBy" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "InspectionIssueResolutionTrail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."InspectionIssueResolution" (
    "id" SERIAL NOT NULL,
    "inspectionId" INTEGER NOT NULL,
    "status" "public"."InspectionIssueStatus" NOT NULL DEFAULT 'OPEN',
    "issueImages" TEXT[],
    "issueDescription" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,
    "isParent" BOOLEAN NOT NULL DEFAULT false,
    "parentId" INTEGER,
    "vin" TEXT NOT NULL,

    CONSTRAINT "InspectionIssueResolution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."InspectionResolutionComments" (
    "id" SERIAL NOT NULL,
    "inspectionIssueId" INTEGER,
    "inspectionId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "comment" TEXT NOT NULL,
    "type" "public"."CommentType" NOT NULL DEFAULT 'null',
    "voiceClipUrl" TEXT,
    "inspectionIssueResolutionTrailId" INTEGER,

    CONSTRAINT "InspectionResolutionComments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."InspectionResolutionImages" (
    "id" SERIAL NOT NULL,
    "inspectionIssueId" INTEGER,
    "inspectionId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "imageUrl" TEXT NOT NULL,
    "type" "public"."ImageType" NOT NULL DEFAULT 'null',
    "inspectionIssueResolutionTrailId" INTEGER,

    CONSTRAINT "InspectionResolutionImages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Model" (
    "id" SERIAL NOT NULL,
    "modelCode" TEXT,
    "modelName" TEXT,
    "modelYear" TIMESTAMP(3),
    "modelMaker" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,

    CONSTRAINT "Model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ModelImageMap" (
    "id" SERIAL NOT NULL,
    "model" INTEGER NOT NULL,
    "view" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,

    CONSTRAINT "ModelImageMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ModelVinMap" (
    "id" SERIAL NOT NULL,
    "vin" TEXT NOT NULL,
    "model" INTEGER NOT NULL,
    "production_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "ModelVinMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Permission" (
    "id" SERIAL NOT NULL,
    "subject" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'read',
    "role" INTEGER NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."roles" (
    "id" SERIAL NOT NULL,
    "identifier" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."RoleActionMap" (
    "id" SERIAL NOT NULL,

    CONSTRAINT "RoleActionMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "first_name" TEXT,
    "last_name" TEXT,
    "password" TEXT NOT NULL,
    "roleId" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Workline" (
    "id" SERIAL NOT NULL,
    "line_no" INTEGER NOT NULL,
    "line_name" TEXT,
    "description" TEXT,
    "active" "public"."worklineStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER,
    "updatedBy" INTEGER,

    CONSTRAINT "Workline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WorklineModelMap" (
    "id" SERIAL NOT NULL,
    "workline" INTEGER NOT NULL,
    "model" INTEGER,
    "activeDay" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,

    CONSTRAINT "WorklineModelMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Workstation" (
    "id" SERIAL NOT NULL,
    "workline" INTEGER NOT NULL,
    "station_no" INTEGER,
    "order" INTEGER NOT NULL,
    "STATUS" "public"."workstationStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,

    CONSTRAINT "Workstation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."WorkstationChecklistItemMap" (
    "id" SERIAL NOT NULL,
    "workstation" INTEGER NOT NULL,
    "checklistItem" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,

    CONSTRAINT "WorkstationChecklistItemMap_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_identifier_key" ON "public"."roles"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- AddForeignKey
ALTER TABLE "public"."Checklist" ADD CONSTRAINT "Checklist_model_fkey" FOREIGN KEY ("model") REFERENCES "public"."Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Checklist" ADD CONSTRAINT "Checklist_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "public"."Checklist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Checklist" ADD CONSTRAINT "Checklist_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Checklist" ADD CONSTRAINT "Checklist_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Inspection" ADD CONSTRAINT "Inspection_checklistItem_fkey" FOREIGN KEY ("checklistItem") REFERENCES "public"."Checklist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Inspection" ADD CONSTRAINT "Inspection_workstationId_fkey" FOREIGN KEY ("workstationId") REFERENCES "public"."Workstation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Inspection" ADD CONSTRAINT "Inspection_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Inspection" ADD CONSTRAINT "Inspection_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Inspection" ADD CONSTRAINT "Inspection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionIssueResolutionTrail" ADD CONSTRAINT "InspectionIssueResolutionTrail_inspectionIssueId_fkey" FOREIGN KEY ("inspectionIssueId") REFERENCES "public"."InspectionIssueResolution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionIssueResolutionTrail" ADD CONSTRAINT "InspectionIssueResolutionTrail_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "public"."Inspection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "public"."InspectionIssueResolution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionResolutionComments" ADD CONSTRAINT "InspectionResolutionComments_inspectionIssueId_fkey" FOREIGN KEY ("inspectionIssueId") REFERENCES "public"."InspectionIssueResolution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionResolutionComments" ADD CONSTRAINT "InspectionResolutionComments_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "public"."Inspection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionResolutionComments" ADD CONSTRAINT "InspectionResolutionComments_inspectionIssueResolutionTrai_fkey" FOREIGN KEY ("inspectionIssueResolutionTrailId") REFERENCES "public"."InspectionIssueResolutionTrail"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionResolutionImages" ADD CONSTRAINT "InspectionResolutionImages_inspectionIssueId_fkey" FOREIGN KEY ("inspectionIssueId") REFERENCES "public"."InspectionIssueResolution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionResolutionImages" ADD CONSTRAINT "InspectionResolutionImages_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "public"."Inspection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InspectionResolutionImages" ADD CONSTRAINT "InspectionResolutionImages_inspectionIssueResolutionTrailI_fkey" FOREIGN KEY ("inspectionIssueResolutionTrailId") REFERENCES "public"."InspectionIssueResolutionTrail"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Model" ADD CONSTRAINT "Model_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Model" ADD CONSTRAINT "Model_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ModelImageMap" ADD CONSTRAINT "ModelImageMap_model_fkey" FOREIGN KEY ("model") REFERENCES "public"."Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ModelVinMap" ADD CONSTRAINT "ModelVinMap_model_fkey" FOREIGN KEY ("model") REFERENCES "public"."Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Permission" ADD CONSTRAINT "Permission_role_fkey" FOREIGN KEY ("role") REFERENCES "public"."roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."users" ADD CONSTRAINT "users_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "public"."roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Workline" ADD CONSTRAINT "Workline_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Workline" ADD CONSTRAINT "Workline_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_workline_fkey" FOREIGN KEY ("workline") REFERENCES "public"."Workline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_model_fkey" FOREIGN KEY ("model") REFERENCES "public"."Model"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Workstation" ADD CONSTRAINT "Workstation_workline_fkey" FOREIGN KEY ("workline") REFERENCES "public"."Workline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Workstation" ADD CONSTRAINT "Workstation_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Workstation" ADD CONSTRAINT "Workstation_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_workstation_fkey" FOREIGN KEY ("workstation") REFERENCES "public"."Workstation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_checklistItem_fkey" FOREIGN KEY ("checklistItem") REFERENCES "public"."Checklist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
