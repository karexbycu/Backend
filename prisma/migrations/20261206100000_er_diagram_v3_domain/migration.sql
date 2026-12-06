-- AlterTable
ALTER TABLE "User" ADD COLUMN     "username" TEXT;

-- CreateTable
CREATE TABLE "Caregiver" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "alias" TEXT,
    "tel" VARCHAR(30),
    "experienceYears" INTEGER,
    "address" TEXT,
    "height" DECIMAL(6,2),
    "weight" DECIMAL(6,2),
    "gender" VARCHAR(30),

    CONSTRAINT "Caregiver_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Guardian" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tel" VARCHAR(30),
    "alias" TEXT,

    CONSTRAINT "Guardian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Institution" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "institutionName" TEXT NOT NULL,
    "institutionType" TEXT,
    "address" TEXT,
    "tel" VARCHAR(30),
    "licenseNumber" TEXT,
    "certificationNeeded" TEXT,
    "skillsNeeded" TEXT,
    "workTypeNeeded" TEXT,

    CONSTRAINT "Institution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" UUID NOT NULL,
    "guardianId" UUID NOT NULL,
    "institutionId" UUID,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Patient" (
    "id" UUID NOT NULL,
    "guardianId" UUID NOT NULL,
    "institutionId" UUID,
    "alias" TEXT,
    "gender" VARCHAR(30),
    "weight" DECIMAL(6,2),
    "height" DECIMAL(6,2),
    "careLocation" TEXT,

    CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "School" (
    "id" UUID NOT NULL,
    "schoolName" TEXT NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certification" (
    "id" UUID NOT NULL,
    "certificateType" TEXT,
    "picturePath" TEXT,
    "certificateDate" TIMESTAMP(3),
    "caregiverId" UUID,
    "schoolId" UUID,

    CONSTRAINT "Certification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Guarantors" (
    "id" UUID NOT NULL,
    "caregiverId" UUID NOT NULL,
    "relationship" TEXT,
    "fullname" TEXT NOT NULL,
    "tel" VARCHAR(30),

    CONSTRAINT "Guarantors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" UUID NOT NULL,
    "categoryName" TEXT NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Disease" (
    "id" UUID NOT NULL,
    "diseaseName" TEXT NOT NULL,
    "patientId" UUID NOT NULL,

    CONSTRAINT "Disease_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skills" (
    "id" UUID NOT NULL,
    "skillName" TEXT NOT NULL,
    "caregiverId" UUID NOT NULL,

    CONSTRAINT "Skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkSchedule" (
    "id" UUID NOT NULL,
    "timeActive" TEXT,
    "dayActive" TEXT,
    "scheduleStatus" TEXT,
    "caregiverId" UUID NOT NULL,

    CONSTRAINT "WorkSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchingRequest" (
    "id" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "matchScore" DECIMAL(8,3),
    "matchStatus" TEXT,

    CONSTRAINT "MatchingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchingRequestDetail" (
    "id" UUID NOT NULL,
    "matchingRequestId" UUID NOT NULL,
    "caregiverId" UUID NOT NULL,
    "patientNeedId" UUID,
    "skillId" UUID,
    "workScheduleId" UUID,
    "patientQuestionId" UUID,
    "caregiverQuestionId" UUID,

    CONSTRAINT "MatchingRequestDetail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PatientNeed" (
    "id" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "mandatoryLevel" TEXT,
    "optionService" TEXT,
    "needStatus" TEXT,
    "scheduleRequest" TEXT,

    CONSTRAINT "PatientNeed_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PatientQuestion" (
    "id" UUID NOT NULL,
    "patientId" UUID NOT NULL,
    "patientQuestion" TEXT NOT NULL,
    "patientChoice" TEXT,

    CONSTRAINT "PatientQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaregiverQuestion" (
    "id" UUID NOT NULL,
    "caregiverId" UUID NOT NULL,
    "caregiverQuestion" TEXT NOT NULL,
    "caregiverChoice" TEXT,

    CONSTRAINT "CaregiverQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Engagement" (
    "id" UUID NOT NULL,
    "completePercent" DECIMAL(5,2),
    "views" INTEGER NOT NULL DEFAULT 0,
    "mediaId" UUID,

    CONSTRAINT "Engagement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" UUID NOT NULL,
    "matchingRequestId" UUID NOT NULL,
    "clientId" UUID NOT NULL,
    "caregiverId" UUID,
    "workDate" TIMESTAMP(3),
    "status" TEXT,
    "duration" TEXT,
    "wagePerDay" DECIMAL(10,2),
    "address" TEXT,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" UUID NOT NULL,
    "amount" DECIMAL(12,2),
    "paymentStatus" TEXT,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receipt" (
    "id" UUID NOT NULL,
    "guardianId" UUID NOT NULL,
    "institutionId" UUID NOT NULL,
    "paymentId" UUID NOT NULL,
    "serviceFee" DECIMAL(10,2),
    "dateStart" TIMESTAMP(3),
    "dateEnd" TIMESTAMP(3),

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Media" (
    "id" UUID NOT NULL,
    "mediaName" TEXT NOT NULL,
    "duration" INTEGER,
    "caregiverId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "templateId" UUID,

    CONSTRAINT "Media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Templates" (
    "id" UUID NOT NULL,
    "templateName" TEXT NOT NULL,
    "fileLocation" TEXT,

    CONSTRAINT "Templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transcript" (
    "id" UUID NOT NULL,
    "caregiverId" UUID NOT NULL,
    "gpa" DECIMAL(4,2),
    "totalCredit" DECIMAL(8,2),
    "academicYear" TEXT,
    "academyName" TEXT,

    CONSTRAINT "Transcript_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TranscriptDetail" (
    "id" UUID NOT NULL,
    "transcriptId" UUID NOT NULL,
    "subjectName" TEXT NOT NULL,
    "grade" TEXT,
    "credit" DECIMAL(6,2),

    CONSTRAINT "TranscriptDetail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatQuery" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "chatText" TEXT NOT NULL,

    CONSTRAINT "ChatQuery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Caregiver_userId_key" ON "Caregiver"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Guardian_userId_key" ON "Guardian"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Institution_userId_key" ON "Institution"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Client_guardianId_key" ON "Client"("guardianId");

-- CreateIndex
CREATE UNIQUE INDEX "Client_institutionId_key" ON "Client"("institutionId");

-- CreateIndex
CREATE INDEX "Patient_guardianId_idx" ON "Patient"("guardianId");

-- CreateIndex
CREATE INDEX "Patient_institutionId_idx" ON "Patient"("institutionId");

-- CreateIndex
CREATE INDEX "Certification_caregiverId_idx" ON "Certification"("caregiverId");

-- CreateIndex
CREATE INDEX "Certification_schoolId_idx" ON "Certification"("schoolId");

-- CreateIndex
CREATE INDEX "Guarantors_caregiverId_idx" ON "Guarantors"("caregiverId");

-- CreateIndex
CREATE INDEX "Disease_patientId_idx" ON "Disease"("patientId");

-- CreateIndex
CREATE INDEX "MatchingRequest_patientId_idx" ON "MatchingRequest"("patientId");

-- CreateIndex
CREATE INDEX "MatchingRequestDetail_matchingRequestId_idx" ON "MatchingRequestDetail"("matchingRequestId");

-- CreateIndex
CREATE INDEX "MatchingRequestDetail_caregiverId_idx" ON "MatchingRequestDetail"("caregiverId");

-- CreateIndex
CREATE INDEX "PatientNeed_patientId_idx" ON "PatientNeed"("patientId");

-- CreateIndex
CREATE INDEX "PatientQuestion_patientId_idx" ON "PatientQuestion"("patientId");

-- CreateIndex
CREATE INDEX "CaregiverQuestion_caregiverId_idx" ON "CaregiverQuestion"("caregiverId");

-- CreateIndex
CREATE UNIQUE INDEX "Engagement_mediaId_key" ON "Engagement"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "Contract_matchingRequestId_key" ON "Contract"("matchingRequestId");

-- CreateIndex
CREATE INDEX "Contract_clientId_idx" ON "Contract"("clientId");

-- CreateIndex
CREATE INDEX "Receipt_guardianId_idx" ON "Receipt"("guardianId");

-- CreateIndex
CREATE INDEX "Receipt_institutionId_idx" ON "Receipt"("institutionId");

-- CreateIndex
CREATE INDEX "Receipt_paymentId_idx" ON "Receipt"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "Media_templateId_key" ON "Media"("templateId");

-- CreateIndex
CREATE INDEX "Media_caregiverId_idx" ON "Media"("caregiverId");

-- CreateIndex
CREATE INDEX "Media_categoryId_idx" ON "Media"("categoryId");

-- CreateIndex
CREATE INDEX "Transcript_caregiverId_idx" ON "Transcript"("caregiverId");

-- CreateIndex
CREATE INDEX "TranscriptDetail_transcriptId_idx" ON "TranscriptDetail"("transcriptId");

-- CreateIndex
CREATE INDEX "ChatQuery_userId_idx" ON "ChatQuery"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- AddForeignKey
ALTER TABLE "Caregiver" ADD CONSTRAINT "Caregiver_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Guardian" ADD CONSTRAINT "Guardian_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Institution" ADD CONSTRAINT "Institution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "Guardian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Patient" ADD CONSTRAINT "Patient_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "Guardian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Patient" ADD CONSTRAINT "Patient_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certification" ADD CONSTRAINT "Certification_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certification" ADD CONSTRAINT "Certification_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Guarantors" ADD CONSTRAINT "Guarantors_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Disease" ADD CONSTRAINT "Disease_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Skills" ADD CONSTRAINT "Skills_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSchedule" ADD CONSTRAINT "WorkSchedule_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequest" ADD CONSTRAINT "MatchingRequest_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequestDetail" ADD CONSTRAINT "MatchingRequestDetail_matchingRequestId_fkey" FOREIGN KEY ("matchingRequestId") REFERENCES "MatchingRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequestDetail" ADD CONSTRAINT "MatchingRequestDetail_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequestDetail" ADD CONSTRAINT "MatchingRequestDetail_patientNeedId_fkey" FOREIGN KEY ("patientNeedId") REFERENCES "PatientNeed"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequestDetail" ADD CONSTRAINT "MatchingRequestDetail_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequestDetail" ADD CONSTRAINT "MatchingRequestDetail_workScheduleId_fkey" FOREIGN KEY ("workScheduleId") REFERENCES "WorkSchedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequestDetail" ADD CONSTRAINT "MatchingRequestDetail_patientQuestionId_fkey" FOREIGN KEY ("patientQuestionId") REFERENCES "PatientQuestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchingRequestDetail" ADD CONSTRAINT "MatchingRequestDetail_caregiverQuestionId_fkey" FOREIGN KEY ("caregiverQuestionId") REFERENCES "CaregiverQuestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatientNeed" ADD CONSTRAINT "PatientNeed_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatientQuestion" ADD CONSTRAINT "PatientQuestion_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaregiverQuestion" ADD CONSTRAINT "CaregiverQuestion_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Engagement" ADD CONSTRAINT "Engagement_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_matchingRequestId_fkey" FOREIGN KEY ("matchingRequestId") REFERENCES "MatchingRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "Guardian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transcript" ADD CONSTRAINT "Transcript_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES "Caregiver"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TranscriptDetail" ADD CONSTRAINT "TranscriptDetail_transcriptId_fkey" FOREIGN KEY ("transcriptId") REFERENCES "Transcript"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatQuery" ADD CONSTRAINT "ChatQuery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

