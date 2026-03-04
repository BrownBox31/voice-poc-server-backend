-- CreateEnum
CREATE TYPE "ViewDirection" AS ENUM ('LEFT', 'RIGHT', 'TOP', 'BOTTOM', 'FRONT', 'BACK', 'ALL');

-- CreateEnum
CREATE TYPE "InspectionIssueStatus" AS ENUM ('OPEN', 'CLOSED', 'ONGOING');

-- CreateEnum
CREATE TYPE "CommentType" AS ENUM ('INSPECTION_COMMENT', 'GENERATED_INSPECTION_COMMENT', 'RESOLUTION_COMMENT', 'GENERATED_RESOLUTION_COMMENT', 'null');

-- CreateEnum
CREATE TYPE "ImageType" AS ENUM ('INSPECTIONISSUE', 'RESOLUTION', 'null');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('NEW', 'PROCESS', 'ERROR');

-- CreateEnum
CREATE TYPE "InspectionResult" AS ENUM ('PASS', 'FAIL', 'null', 'UNDER_PROGRESS');

-- CreateEnum
CREATE TYPE "worklineStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'UNDEFINED');

-- CreateEnum
CREATE TYPE "workstationStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'UNDEFINED');

-- CreateTable
CREATE TABLE "Checklist" (
    "id" SERIAL NOT NULL,
    "item_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "model" INTEGER NOT NULL,
    "view" "ViewDirection" NOT NULL DEFAULT 'ALL',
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
CREATE TABLE "Company" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL DEFAULT 'placehoder',
    "address" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InspectionIssueResolutionTrail" (
    "id" SERIAL NOT NULL,
    "inspectionIssueId" INTEGER NOT NULL,
    "description" TEXT,
    "createdBy" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "InspectionIssueResolutionTrail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InspectionIssueResolution" (
    "id" SERIAL NOT NULL,
    "inspectionId" INTEGER,
    "status" "InspectionIssueStatus" NOT NULL DEFAULT 'OPEN',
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
CREATE TABLE "InspectionResolutionComments" (
    "id" SERIAL NOT NULL,
    "inspectionIssueId" INTEGER,
    "inspectionId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "comment" TEXT NOT NULL,
    "type" "CommentType" NOT NULL DEFAULT 'null',
    "voiceClipUrl" TEXT,
    "startTime" DOUBLE PRECISION,
    "endTime" DOUBLE PRECISION,
    "inspectionIssueResolutionTrailId" INTEGER,

    CONSTRAINT "InspectionResolutionComments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InspectionResolutionImages" (
    "id" SERIAL NOT NULL,
    "inspectionIssueId" INTEGER,
    "inspectionId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "imageUrl" TEXT NOT NULL,
    "type" "ImageType" NOT NULL DEFAULT 'null',
    "inspectionIssueResolutionTrailId" INTEGER,

    CONSTRAINT "InspectionResolutionImages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InspectionSession" (
    "id" SERIAL NOT NULL,
    "vin" TEXT NOT NULL,
    "workstationId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,
    "updatedAt" TIMESTAMP(3),
    "sessionNumber" INTEGER NOT NULL,

    CONSTRAINT "InspectionSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inspection" (
    "id" SERIAL NOT NULL,
    "vin" TEXT NOT NULL,
    "checklistItem" INTEGER NOT NULL,
    "result" "InspectionResult" NOT NULL DEFAULT 'null',
    "status" "InspectionStatus" NOT NULL DEFAULT 'NEW',
    "audioUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,
    "workstationId" INTEGER NOT NULL,
    "userId" INTEGER,
    "sessionId" INTEGER NOT NULL,

    CONSTRAINT "Inspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelImageMap" (
    "id" SERIAL NOT NULL,
    "model" INTEGER NOT NULL,
    "view" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,

    CONSTRAINT "ModelImageMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelVinMap" (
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
CREATE TABLE "Model" (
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
    "company" INTEGER NOT NULL,

    CONSTRAINT "Model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" SERIAL NOT NULL,
    "subject" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'read',
    "role" INTEGER NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Plant" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "company" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "Plant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoleActionMap" (
    "id" SERIAL NOT NULL,

    CONSTRAINT "RoleActionMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "identifier" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "first_name" TEXT,
    "last_name" TEXT,
    "password" TEXT NOT NULL,
    "roleId" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),
    "company" INTEGER NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorklineModelMap" (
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
CREATE TABLE "Workline" (
    "id" SERIAL NOT NULL,
    "line_no" INTEGER NOT NULL,
    "line_name" TEXT,
    "description" TEXT,
    "active" "worklineStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER,
    "updatedBy" INTEGER,
    "plant" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Workline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkstationChecklistItemMap" (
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

-- CreateTable
CREATE TABLE "Workstation" (
    "id" SERIAL NOT NULL,
    "workline" INTEGER NOT NULL,
    "station_no" INTEGER,
    "order" INTEGER NOT NULL,
    "STATUS" "workstationStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "createdBy" INTEGER NOT NULL,
    "updatedBy" INTEGER,

    CONSTRAINT "Workstation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_identifier_key" ON "roles"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "Checklist" ADD CONSTRAINT "Checklist_model_fkey" FOREIGN KEY ("model") REFERENCES "Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checklist" ADD CONSTRAINT "Checklist_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Checklist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checklist" ADD CONSTRAINT "Checklist_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Checklist" ADD CONSTRAINT "Checklist_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolutionTrail" ADD CONSTRAINT "InspectionIssueResolutionTrail_inspectionIssueId_fkey" FOREIGN KEY ("inspectionIssueId") REFERENCES "InspectionIssueResolution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolutionTrail" ADD CONSTRAINT "InspectionIssueResolutionTrail_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "Inspection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionIssueResolution" ADD CONSTRAINT "InspectionIssueResolution_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "InspectionIssueResolution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionResolutionComments" ADD CONSTRAINT "InspectionResolutionComments_inspectionIssueId_fkey" FOREIGN KEY ("inspectionIssueId") REFERENCES "InspectionIssueResolution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionResolutionComments" ADD CONSTRAINT "InspectionResolutionComments_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "Inspection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionResolutionComments" ADD CONSTRAINT "InspectionResolutionComments_inspectionIssueResolutionTrai_fkey" FOREIGN KEY ("inspectionIssueResolutionTrailId") REFERENCES "InspectionIssueResolutionTrail"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionResolutionImages" ADD CONSTRAINT "InspectionResolutionImages_inspectionIssueId_fkey" FOREIGN KEY ("inspectionIssueId") REFERENCES "InspectionIssueResolution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionResolutionImages" ADD CONSTRAINT "InspectionResolutionImages_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "Inspection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionResolutionImages" ADD CONSTRAINT "InspectionResolutionImages_inspectionIssueResolutionTrailI_fkey" FOREIGN KEY ("inspectionIssueResolutionTrailId") REFERENCES "InspectionIssueResolutionTrail"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionSession" ADD CONSTRAINT "InspectionSession_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InspectionSession" ADD CONSTRAINT "InspectionSession_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_checklistItem_fkey" FOREIGN KEY ("checklistItem") REFERENCES "Checklist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_workstationId_fkey" FOREIGN KEY ("workstationId") REFERENCES "Workstation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "InspectionSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelImageMap" ADD CONSTRAINT "ModelImageMap_model_fkey" FOREIGN KEY ("model") REFERENCES "Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelVinMap" ADD CONSTRAINT "ModelVinMap_model_fkey" FOREIGN KEY ("model") REFERENCES "Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_company_fkey" FOREIGN KEY ("company") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permission" ADD CONSTRAINT "Permission_role_fkey" FOREIGN KEY ("role") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Plant" ADD CONSTRAINT "Plant_company_fkey" FOREIGN KEY ("company") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_company_fkey" FOREIGN KEY ("company") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_workline_fkey" FOREIGN KEY ("workline") REFERENCES "Workline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_model_fkey" FOREIGN KEY ("model") REFERENCES "Model"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorklineModelMap" ADD CONSTRAINT "WorklineModelMap_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workline" ADD CONSTRAINT "Workline_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workline" ADD CONSTRAINT "Workline_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workline" ADD CONSTRAINT "Workline_plant_fkey" FOREIGN KEY ("plant") REFERENCES "Plant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_workstation_fkey" FOREIGN KEY ("workstation") REFERENCES "Workstation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_checklistItem_fkey" FOREIGN KEY ("checklistItem") REFERENCES "Checklist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkstationChecklistItemMap" ADD CONSTRAINT "WorkstationChecklistItemMap_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workstation" ADD CONSTRAINT "Workstation_workline_fkey" FOREIGN KEY ("workline") REFERENCES "Workline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workstation" ADD CONSTRAINT "Workstation_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workstation" ADD CONSTRAINT "Workstation_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
