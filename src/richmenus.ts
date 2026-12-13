// Post-registration rich menus, one per registration type.
// The names are the keys that scripts/richmenu-create.ts writes to the RichMenu table.
import {prisma} from './db';
import type {ProfileType} from './registration';

export const menuNames: Record<ProfileType, string> = {
  CAREGIVER: 'KAREX · ผู้ดูแลอิสระ',
  PROVIDER_FACILITY: 'KAREX · สถานบริบาล (ให้บริการ)',
  INDIVIDUAL: 'KAREX · บุคคล/ครอบครัว',
  CLIENT_FACILITY: 'KAREX · สถานบริบาล (รับบริการ)',
};

// Which registration type the user's active side (primary role) stands for.
// A facility holding both sides gets the menu of the side it is switched to.
export async function activeProfileType(userId: string): Promise<ProfileType | null> {
  const u = await prisma.user.findUnique({
    where: {id: userId},
    select: {
      registeredAt: true, primaryRole: {select: {code: true}},
      caregiver: {select: {id: true}}, guardian: {select: {id: true}},
      institution: {select: {providerProfile: {select: {id: true}}, clientProfile: {select: {id: true}}}},
    },
  });
  if (!u?.registeredAt) return null;
  if (u.primaryRole?.code === 'PROVIDER') return u.institution?.providerProfile ? 'PROVIDER_FACILITY' : u.caregiver ? 'CAREGIVER' : null;
  if (u.primaryRole?.code === 'CUSTOMER') return u.institution?.clientProfile ? 'CLIENT_FACILITY' : u.guardian ? 'INDIVIDUAL' : null;
  return null;
}

// The rich menu for the user's registration type, if that menu has been created.
export async function profileMenu(userId: string) {
  const type = await activeProfileType(userId);
  if (!type) return null;
  return prisma.richMenu.findFirst({where: {name: menuNames[type], isActive: true, lineRichMenuId: {not: null}}});
}
