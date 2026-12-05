import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Reserved synthetic IDs: deliberately not valid LINE user IDs (LINE IDs use U + hex).
// The TEST- prefix is also the only deletion selector used by this script.
const marker = 'TEST-LOCAL-ONLY';
const accounts = [
  { role: 'GUEST', lineUserId: `${marker}-GUEST`, firstName: 'Test', lastName: 'Guest' },
  { role: 'CUSTOMER', lineUserId: `${marker}-CUSTOMER`, firstName: 'Test', lastName: 'Customer' },
  { role: 'STAFF', lineUserId: `${marker}-STAFF`, firstName: 'Test', lastName: 'Staff' },
  { role: 'ADMIN', lineUserId: `${marker}-ADMIN`, firstName: 'Test', lastName: 'Admin' },
] as const;

function verifyDevDatabaseConfig() {
  const value = process.env.DATABASE_URL?.trim();
  if (!value) throw new Error('Refusing to modify test fixtures: DATABASE_URL is not configured.');

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Refusing to modify test fixtures: DATABASE_URL is invalid.');
  }

  const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  const hostIsLocal = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  const supportedProtocol = ['postgres:', 'postgresql:'].includes(url.protocol);
  if (!supportedProtocol || !hostIsLocal || url.port !== '5433' || database !== 'line_oa_dev' || decodeURIComponent(url.username) !== 'line_oa_dev') {
    throw new Error('Refusing to modify test fixtures: DATABASE_URL must target line_oa_dev@localhost:5433/line_oa_dev.');
  }
}

async function verifyLiveDevDatabase() {
  verifyDevDatabaseConfig();
  let identity: { databaseName: string; databaseUser: string } | undefined;
  try {
    [identity] = await prisma.$queryRaw<Array<{ databaseName: string; databaseUser: string }>>`
      SELECT current_database() AS "databaseName", current_user AS "databaseUser"
    `;
  } catch {
    throw new Error('Refusing to modify test fixtures: could not verify the connected database identity.');
  }
  if (identity?.databaseName !== 'line_oa_dev' || identity.databaseUser !== 'line_oa_dev') {
    throw new Error('Refusing to modify test fixtures: the connected database identity is not line_oa_dev.');
  }
}

async function createTestUsers() {
  await verifyLiveDevDatabase();
  const roles = await prisma.role.findMany({ where: { code: { in: accounts.map((x) => x.role) }, isActive: true } });
  const roleByCode = new Map(roles.map((role) => [role.code, role]));
  const missing = accounts.map((x) => x.role).filter((code) => !roleByCode.has(code));
  if (missing.length) throw new Error(`Required active roles are missing: ${missing.join(', ')}. Run npm run db:seed first.`);

  await prisma.$transaction(async (tx) => {
    for (const account of accounts) {
      const existing = await tx.user.findUnique({ where: { lineUserId: account.lineUserId }, select: { id: true } });
      if (existing) {
        const memberships = await tx.userRole.findMany({ where: { userId: existing.id }, include: { role: { select: { code: true } } } });
        if (memberships.some((membership) => membership.role.code !== account.role)) {
          throw new Error(`Refusing to modify ${account.lineUserId}: it has a non-test role assignment.`);
        }
      }
      const role = roleByCode.get(account.role)!;
      const user = await tx.user.upsert({
        where: { lineUserId: account.lineUserId },
        create: {
          lineUserId: account.lineUserId,
          firstName: account.firstName,
          lastName: account.lastName,
          displayName: `${account.firstName} ${account.lastName}`,
          primaryRoleId: role.id,
          registeredAt: null,
        },
        update: { firstName: account.firstName, lastName: account.lastName, displayName: `${account.firstName} ${account.lastName}`, primaryRoleId: role.id },
      });
      await tx.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        create: { userId: user.id, roleId: role.id, assignedBy: `test-fixture:${marker}` },
        update: { assignedBy: `test-fixture:${marker}` },
      });
    }
  });

  const grouped = await prisma.user.groupBy({ by: ['primaryRoleId'], where: { lineUserId: { in: accounts.map((x) => x.lineUserId) } }, _count: { _all: true } });
  const membershipCount = await prisma.userRole.count({ where: { user: { lineUserId: { in: accounts.map((x) => x.lineUserId) } } } });
  console.log(`Test users present: ${grouped.reduce((total, item) => total + item._count._all, 0)}; role assignments: ${membershipCount}; expected users: 4.`);
  for (const account of accounts) {
    const user = await prisma.user.findUniqueOrThrow({ where: { lineUserId: account.lineUserId }, include: { primaryRole: true, roles: { include: { role: true } } } });
    console.log(`${account.role}: primary=${user.primaryRole?.code ?? 'none'}, assigned=${user.roles.map((x) => x.role.code).join(',') || 'none'}, registered=${user.registeredAt !== null}`);
  }
}

async function deleteTestUsers() {
  await verifyLiveDevDatabase();
  // Hard delete only the four exact reserved IDs. Cascades clean their dependent rows.
  const result = await prisma.user.deleteMany({ where: { lineUserId: { in: accounts.map((x) => x.lineUserId) } } });
  const remaining = await prisma.user.count({ where: { lineUserId: { in: accounts.map((x) => x.lineUserId) } } });
  console.log(`Deleted test users: ${result.count}; remaining test users: ${remaining}.`);
}

async function verifyTestDatabase() {
  await verifyLiveDevDatabase();
  console.log('Verified dev database: line_oa_dev@localhost:5433/line_oa_dev. No fixture data was changed.');
}

async function main() {
  const action = process.argv[2];
  if (action === 'create') await createTestUsers();
  else if (action === 'delete') await deleteTestUsers();
  else if (action === 'verify') await verifyTestDatabase();
  else throw new Error('Usage: npm run db:test-users | npm run db:test-users:delete | npm run db:test-users:verify');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Test user operation failed.');
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
