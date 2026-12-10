// Registration profiles for the four LINE OA entry points (one Mini App, four forms):
//   provider/caregiver   -> PROVIDER + Caregiver
//   provider/facility    -> PROVIDER + Institution + InstitutionProvider
//   customer/individual  -> CUSTOMER + Guardian (+ optional Patient)
//   customer/facility    -> CUSTOMER + Institution + InstitutionClient
// A care facility may hold both sides on one LINE account: the shared Institution row is
// entered once and each side keeps its own profile row.
import {z} from 'zod';
import type {Prisma} from '@prisma/client';
import {prisma} from './db';

export const profileTypes = ['CAREGIVER', 'PROVIDER_FACILITY', 'INDIVIDUAL', 'CLIENT_FACILITY'] as const;
export type ProfileType = (typeof profileTypes)[number];
export type SideRole = 'PROVIDER' | 'CUSTOMER';

export const roleOf = (t: ProfileType): SideRole => (t === 'CAREGIVER' || t === 'PROVIDER_FACILITY' ? 'PROVIDER' : 'CUSTOMER');

const text = (max: number) => z.string().trim().max(max).optional().transform(v => (v ? v : undefined));
const num = (min: number, max: number) =>
  z.preprocess(v => (v === '' || v === null ? undefined : v), z.coerce.number().min(min).max(max).optional());
const int = (min: number, max: number) =>
  z.preprocess(v => (v === '' || v === null ? undefined : v), z.coerce.number().int().min(min).max(max).optional());

export const institutionSchema = z.object({
  institutionName: z.string().trim().min(1).max(200),
  institutionType: text(100),
  licenseNumber: text(100),
  address: text(500),
  tel: text(30),
});

export const providerSideSchema = z.object({servicesOffered: text(1000), capacity: int(0, 100000)});
export const clientSideSchema = z.object({certificationNeeded: text(1000), skillsNeeded: text(1000), workTypeNeeded: text(1000)});

const caregiverSchema = z.object({
  alias: text(100),
  gender: text(30),
  experienceYears: int(0, 80),
  height: num(0, 300),
  weight: num(0, 500),
  address: text(500),
});

const individualSchema = z.object({
  alias: text(100),
  patient: z
    .object({alias: text(100), gender: text(30), weight: num(0, 500), height: num(0, 300), careLocation: text(500)})
    .optional(),
});

export const profileSchemas = {
  CAREGIVER: caregiverSchema,
  PROVIDER_FACILITY: z.object({institution: institutionSchema}).merge(providerSideSchema),
  INDIVIDUAL: individualSchema,
  CLIENT_FACILITY: z.object({institution: institutionSchema}).merge(clientSideSchema),
} satisfies Record<ProfileType, z.ZodTypeAny>;

type Tx = Prisma.TransactionClient;

// Creates or updates the profile rows for one form. Runs inside the registration transaction.
export async function saveProfile(tx: Tx, userId: string, type: ProfileType, raw: unknown, tel?: string) {
  switch (type) {
    case 'CAREGIVER': {
      const p = profileSchemas.CAREGIVER.parse(raw ?? {});
      const data = {...p, tel};
      await tx.caregiver.upsert({where: {userId}, create: {userId, ...data}, update: data});
      return;
    }
    case 'INDIVIDUAL': {
      const p = profileSchemas.INDIVIDUAL.parse(raw ?? {});
      const g = await tx.guardian.upsert({where: {userId}, create: {userId, alias: p.alias, tel}, update: {alias: p.alias, tel}});
      if (p.patient && Object.values(p.patient).some(v => v !== undefined)) await tx.patient.create({data: {guardianId: g.id, ...p.patient}});
      return;
    }
    case 'PROVIDER_FACILITY': {
      const {institution, ...side} = profileSchemas.PROVIDER_FACILITY.parse(raw ?? {});
      const i = await upsertInstitution(tx, userId, institution);
      await tx.institutionProvider.upsert({where: {institutionId: i.id}, create: {institutionId: i.id, ...side}, update: side});
      return;
    }
    case 'CLIENT_FACILITY': {
      const {institution, ...side} = profileSchemas.CLIENT_FACILITY.parse(raw ?? {});
      const i = await upsertInstitution(tx, userId, institution);
      await tx.institutionClient.upsert({where: {institutionId: i.id}, create: {institutionId: i.id, ...side}, update: side});
      return;
    }
  }
}

function upsertInstitution(tx: Tx, userId: string, data: z.infer<typeof institutionSchema>) {
  return tx.institution.upsert({where: {userId}, create: {userId, ...data}, update: data});
}

// What the Mini App needs to know about the signed-in user's registration.
export async function profileSummary(userId: string) {
  const u = await prisma.user.findUniqueOrThrow({
    where: {id: userId},
    select: {
      firstName: true,
      lastName: true,
      phoneNumber: true,
      registeredAt: true,
      primaryRole: {select: {code: true}},
      roles: {select: {role: {select: {code: true}}}},
      caregiver: {select: {id: true}},
      guardian: {select: {id: true}},
      institution: {
        select: {
          institutionName: true,
          institutionType: true,
          licenseNumber: true,
          address: true,
          tel: true,
          providerProfile: {select: {id: true}},
          clientProfile: {select: {id: true}},
        },
      },
    },
  });
  const profiles: ProfileType[] = [];
  if (u.caregiver) profiles.push('CAREGIVER');
  if (u.institution?.providerProfile) profiles.push('PROVIDER_FACILITY');
  if (u.guardian) profiles.push('INDIVIDUAL');
  if (u.institution?.clientProfile) profiles.push('CLIENT_FACILITY');
  const {providerProfile: _p, clientProfile: _c, ...institution} = u.institution ?? {providerProfile: null, clientProfile: null};
  return {
    registered: Boolean(u.registeredAt),
    firstName: u.firstName,
    lastName: u.lastName,
    phoneNumber: u.phoneNumber,
    primaryRole: u.primaryRole?.code ?? null,
    roles: u.roles.map(r => r.role.code),
    profiles,
    institution: u.institution ? institution : null,
  };
}
