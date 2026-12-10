/*
  Warnings:

  - You are about to drop the column `certificationNeeded` on the `Institution` table. All the data in the column will be lost.
  - You are about to drop the column `skillsNeeded` on the `Institution` table. All the data in the column will be lost.
  - You are about to drop the column `workTypeNeeded` on the `Institution` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Institution" DROP COLUMN "certificationNeeded",
DROP COLUMN "skillsNeeded",
DROP COLUMN "workTypeNeeded";

-- CreateTable
CREATE TABLE "InstitutionProvider" (
    "id" UUID NOT NULL,
    "institutionId" UUID NOT NULL,
    "servicesOffered" TEXT,
    "capacity" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstitutionProvider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstitutionClient" (
    "id" UUID NOT NULL,
    "institutionId" UUID NOT NULL,
    "certificationNeeded" TEXT,
    "skillsNeeded" TEXT,
    "workTypeNeeded" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstitutionClient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstitutionProvider_institutionId_key" ON "InstitutionProvider"("institutionId");

-- CreateIndex
CREATE UNIQUE INDEX "InstitutionClient_institutionId_key" ON "InstitutionClient"("institutionId");

-- AddForeignKey
ALTER TABLE "InstitutionProvider" ADD CONSTRAINT "InstitutionProvider_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionClient" ADD CONSTRAINT "InstitutionClient_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
