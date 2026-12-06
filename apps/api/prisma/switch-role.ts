import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const prisma = new PrismaClient();
const validLineUserId = /^U[0-9a-f]{32}$/i;
const supportedRoles = ['CUSTOMER', 'PROVIDER'] as const;
type SupportedRole = (typeof supportedRoles)[number];

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required in .env.dev`);
  return value;
}

function verifyDevDatabase(): void {
  const url = new URL(required('DATABASE_URL'));
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  const hostIsLocal = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  if (!hostIsLocal || url.port !== '5433' || database !== 'line_oa_dev') {
    throw new Error('Refusing to run: DATABASE_URL must point to localhost:5433/line_oa_dev');
  }
}

function lineError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    return `LINE API request failed${status ? ` (HTTP ${status})` : ''}`;
  }
  return 'LINE API request failed';
}

async function verifyDevOfficialAccount(): Promise<void> {
  const expectedBasicId = required('DEV_LINE_OA_BASIC_ID');
  const accessToken = required('LINE_CHANNEL_ACCESS_TOKEN');
  try {
    const response = await axios.get<{ basicId?: string }>('https://api.line.me/v2/bot/info', {
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 10000,
    });
    if (!response.data.basicId || response.data.basicId !== expectedBasicId) {
      throw new Error('LINE OA identity does not match DEV_LINE_OA_BASIC_ID');
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'LINE OA identity does not match DEV_LINE_OA_BASIC_ID') throw error;
    throw new Error(`${lineError(error)}; development OA identity could not be verified`);
  }
}

async function main(): Promise<void> {
  const [lineUserId, requestedRole, ...flags] = process.argv.slice(2);
  if (!lineUserId || !supportedRoles.includes(requestedRole as SupportedRole) || flags.length) {
    throw new Error('Usage: npm run dev:switch-role -- <LINE_USER_ID> <CUSTOMER|PROVIDER>');
  }
  if (!validLineUserId.test(lineUserId)) throw new Error('LINE_USER_ID must be a LINE user ID (U followed by 32 hex characters)');

  // Both identity checks happen before any DB write or LINE operation that changes user state.
  verifyDevDatabase();
  await verifyDevOfficialAccount();

  const roleCode = requestedRole as SupportedRole;
  const user = await prisma.user.findUnique({
    where: { lineUserId },
    include: { roles: { include: { role: { select: { code: true } } } } },
  });
  if (!user) throw new Error('No user with that LINE ID exists in the verified dev database');
  const role = await prisma.role.findFirst({ where: { code: roleCode, isActive: true } });
  if (!role) throw new Error(`Active ${roleCode} role is missing in the dev database`);

  const rl = createInterface({ input, output });
  let answer = '';
  try {
    answer = await rl.question(`Verified dev DB and OA. Set this account's primary role to ${roleCode} and sync its rich menu? Type ${roleCode} to continue: `);
  } finally {
    rl.close();
  }
  if (answer.trim() !== roleCode) throw new Error('Cancelled; no role change was made');

  const oldRole = await prisma.role.findUnique({ where: { id: user.primaryRoleId ?? '' }, select: { code: true } });
  await prisma.$transaction(async (tx) => {
    await tx.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      create: { userId: user.id, roleId: role.id, assignedBy: 'local-dev:role-switch' },
      update: {},
    });
    await tx.user.update({ where: { id: user.id }, data: { primaryRoleId: role.id } });
    await tx.auditLog.create({
      data: {
        targetUserId: user.id,
        action: 'DEV_PRIMARY_ROLE_SWITCHED',
        oldValue: { primaryRole: oldRole?.code ?? null },
        newValue: { primaryRole: roleCode },
      },
    });
  });

  const menu = await prisma.richMenu.findFirst({ where: { roles: { some: { id: role.id } } } });
  const log = await prisma.richMenuSyncLog.create({
    data: { userId: user.id, richMenuId: menu?.id, status: 'PENDING' },
  });
  let syncError: string | undefined;
  try {
    if (menu?.isActive && menu.lineRichMenuId) {
      await axios.post(
        `https://api.line.me/v2/bot/user/${encodeURIComponent(lineUserId)}/richmenu/${encodeURIComponent(menu.lineRichMenuId)}`,
        {},
        { headers: { Authorization: `Bearer ${required('LINE_CHANNEL_ACCESS_TOKEN')}` }, timeout: 10000 },
      );
    } else {
      await axios.delete(`https://api.line.me/v2/bot/user/${encodeURIComponent(lineUserId)}/richmenu`, {
        headers: { Authorization: `Bearer ${required('LINE_CHANNEL_ACCESS_TOKEN')}` },
        timeout: 10000,
      });
    }
  } catch (error) {
    syncError = lineError(error);
  }

  if (syncError) {
    try {
      await prisma.richMenuSyncLog.update({
        where: { id: log.id },
        data: { status: 'FAILED', retryCount: 1, errorMessage: syncError },
      });
    } catch {
      console.error('DB: role change succeeded, but the LINE failure could not be recorded in RichMenuSyncLog.');
      throw new Error(`${syncError}; database role change succeeded`);
    }
    console.error(`Database: primary role changed to ${roleCode}; role assignments were preserved.`);
    console.error(`LINE: rich menu sync failed and was recorded in RichMenuSyncLog (${syncError}).`);
    process.exitCode = 2;
  } else {
    try {
      await prisma.richMenuSyncLog.update({ where: { id: log.id }, data: { status: 'SYNCED', syncedAt: new Date() } });
    } catch {
      console.error(`Database: primary role changed to ${roleCode}; role assignments were preserved, but sync status could not be updated.`);
      console.error(`LINE: rich menu sync succeeded${menu?.lineRichMenuId ? ` (${menu.name})` : ' (unlinked; no active menu configured)'}.`);
      process.exitCode = 2;
      return;
    }
    console.log(`Database: primary role is ${roleCode}; existing role assignments were preserved.`);
    console.log(`LINE: rich menu sync succeeded${menu?.lineRichMenuId ? ` (${menu.name})` : ' (unlinked; no active menu configured)'}.`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Role switch failed');
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
