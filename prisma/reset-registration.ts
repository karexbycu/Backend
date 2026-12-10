// DEV ONLY: makes a LINE account "not registered" again so the registration forms can be
// tested repeatedly with the same LINE account. Deletes the user row; its roles, profiles
// (caregiver, guardian, patients, institution) and refresh tokens are removed by cascade.
//
//   npm run dev:reset-registration -- --latest        (user who logged in most recently)
//   npm run dev:reset-registration -- U0123...         (a LINE user ID)
import {PrismaClient} from '@prisma/client';

const prisma = new PrismaClient();

function verifyDevDatabase() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (!['localhost', '127.0.0.1', '::1'].includes(url.hostname) || url.port !== '5433' || database !== 'line_oa_dev') {
    throw new Error('Refusing to run: DATABASE_URL must point to localhost:5433/line_oa_dev');
  }
}

async function main() {
  verifyDevDatabase();
  const arg = process.argv[2];
  if (!arg) throw new Error('Give a LINE user ID or --latest');
  const user = arg === '--latest'
    ? await prisma.user.findFirst({where: {lastLoginAt: {not: null}}, orderBy: {lastLoginAt: 'desc'}, include: {roles: {include: {role: true}}}})
    : await prisma.user.findUnique({where: {lineUserId: arg}, include: {roles: {include: {role: true}}}});
  if (!user) throw new Error('User not found');
  if (user.roles.some(r => ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(r.role.code))) throw new Error('Refusing to reset a staff/admin account');
  await prisma.user.delete({where: {id: user.id}});
  console.log(`Reset ${user.lineUserId.slice(0, 6)}… (${user.roles.map(r => r.role.code).join(', ') || 'no roles'}): open a registration form again to register as new.`);
}

main().then(() => prisma.$disconnect(), async e => { console.error(e instanceof Error ? e.message : e); await prisma.$disconnect(); process.exit(1); });
