-- Bootstrap accounts were created with registeredAt set, which made LIFF reject
-- them before they could enter their profile. Only clear the marker for accounts
-- still missing profile names and carrying the explicit bootstrap assignment.
UPDATE "User" AS u
SET "registeredAt" = NULL
WHERE u."firstName" IS NULL
  AND u."lastName" IS NULL
  AND EXISTS (
    SELECT 1
    FROM "UserRole" AS ur
    WHERE ur."userId" = u."id"
      AND ur."assignedBy" = 'system:bootstrap'
  );
