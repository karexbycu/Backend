import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const definitions = [
    ['profile.read', 'Read profile'],
    ['users.read', 'Read users'],
    ['users.manage', 'Manage users'],
    ['roles.manage', 'Manage roles'],
    ['roles.assign', 'Assign roles'],
    ['richmenus.manage', 'Manage rich menus'],
    ['listings.manage.own', 'Manage own provider listings'],
    ['providers.read', 'Read registered providers'],
    ['listings.apply', 'Apply to published listings'],
    ['domain.manage', 'Manage ER Diagram V3 domain records'],
  ] as const;
  const permissionIds = new Map<string, string>();

  for (const [code, name] of definitions) {
    const permission = await prisma.permission.upsert({
      where: { code },
      create: { code, name },
      update: { name, isActive: true },
    });
    permissionIds.set(code, permission.id);
  }

  const roles = [
    ['GUEST', 'Guest', ['profile.read']],
    ['CUSTOMER', 'Customer', ['profile.read', 'listings.apply']],
    ['PROVIDER', 'Service provider', ['profile.read', 'listings.manage.own']],
    ['STAFF', 'Staff', ['profile.read', 'users.read', 'providers.read']],
    ['ADMIN', 'Administrator', ['profile.read', 'users.read', 'users.manage', 'roles.manage', 'roles.assign', 'richmenus.manage', 'providers.read', 'domain.manage']],
    ['SUPER_ADMIN', 'Super administrator', ['profile.read', 'users.read', 'users.manage', 'roles.manage', 'roles.assign', 'richmenus.manage', 'providers.read', 'domain.manage']],
  ] as const;

  for (const [code, name, permissions] of roles) {
    const role = await prisma.role.upsert({
      where: { code },
      create: { code, name },
      update: { name, isActive: true },
    });
    await prisma.rolePermission.createMany({
      data: permissions.map(permission => ({ roleId: role.id, permissionId: permissionIds.get(permission)! })),
      skipDuplicates: true,
    });
  }

  const lineUserIds = (process.env.BOOTSTRAP_ADMIN_LINE_USER_IDS ?? '').split(',').map(value => value.trim()).filter(Boolean);
  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
  for (const lineUserId of lineUserIds) {
    const user = await prisma.user.upsert({
      where: { lineUserId },
      create: { lineUserId, registeredAt: null },
      update: {},
    });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: superAdminRole.id } },
      create: { userId: user.id, roleId: superAdminRole.id, assignedBy: 'system:bootstrap' },
      update: {},
    });
    if (!user.primaryRoleId) {
      await prisma.user.update({ where: { id: user.id }, data: { primaryRoleId: superAdminRole.id } });
    }
  }

  console.log(`Seeded required permissions and roles additively; bootstrap admins: ${lineUserIds.length}`);
}

main().finally(() => prisma.$disconnect());
