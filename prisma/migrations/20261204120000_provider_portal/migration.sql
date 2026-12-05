CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');
CREATE TABLE "ProviderListing" (
  "id" UUID NOT NULL,
  "providerId" UUID NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "description" VARCHAR(4000) NOT NULL,
  "contactPhone" VARCHAR(30),
  "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProviderListing_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProviderListing_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ProviderListing_providerId_createdAt_idx" ON "ProviderListing"("providerId", "createdAt");
CREATE INDEX "ProviderListing_status_createdAt_idx" ON "ProviderListing"("status", "createdAt");
