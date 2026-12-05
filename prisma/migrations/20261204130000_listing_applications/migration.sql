CREATE TABLE "ListingApplication" (
  "id" UUID NOT NULL,
  "listingId" UUID NOT NULL,
  "applicantId" UUID NOT NULL,
  "message" VARCHAR(2000),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ListingApplication_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ListingApplication_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "ProviderListing"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ListingApplication_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ListingApplication_listingId_applicantId_key" ON "ListingApplication"("listingId", "applicantId");
CREATE INDEX "ListingApplication_listingId_createdAt_idx" ON "ListingApplication"("listingId", "createdAt");
CREATE INDEX "ListingApplication_applicantId_createdAt_idx" ON "ListingApplication"("applicantId", "createdAt");
