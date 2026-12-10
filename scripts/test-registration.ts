// Checks the four registration profiles and the care-facility two-side flow against the
// dev database. Every row it creates belongs to a throwaway user that is deleted at the end.
// Run: npx tsx scripts/test-registration.ts
import assert from 'node:assert/strict';
import {prisma} from '../src/db';
import {profileSummary, saveProfile, type ProfileType} from '../src/registration';

const inst = {institutionName: 'สถานบริบาลทดสอบ', institutionType: 'ศูนย์ฟื้นฟู', address: 'กรุงเทพฯ', tel: '020000000'};
const samples: Record<ProfileType, unknown> = {
  CAREGIVER: {alias: 'แอน', gender: 'หญิง', experienceYears: '3', height: '160.5', weight: '', address: 'นนทบุรี'},
  INDIVIDUAL: {alias: 'บี', patient: {alias: 'คุณยาย', gender: 'หญิง', weight: '45', careLocation: 'ที่บ้าน'}},
  PROVIDER_FACILITY: {institution: inst, servicesOffered: 'ดูแลผู้สูงอายุ', capacity: '20'},
  CLIENT_FACILITY: {institution: {...inst, address: 'ที่อยู่ใหม่'}, skillsNeeded: 'ป้อนอาหาร', workTypeNeeded: 'รายวัน/รายชั่วโมง'},
};

async function withUser(fn: (id: string) => Promise<void>) {
  const u = await prisma.user.create({data: {lineUserId: `TEST-REG-${Date.now()}-${Math.random()}`, registeredAt: new Date()}});
  try { await fn(u.id); } finally { await prisma.user.delete({where: {id: u.id}}); }
}

async function main() {
  for (const t of ['CAREGIVER', 'INDIVIDUAL'] as const) {
    await withUser(async id => {
      await prisma.$transaction(tx => saveProfile(tx, id, t, samples[t], '0812345678'));
      const s = await profileSummary(id);
      assert.deepEqual(s.profiles, [t]);
      console.log(`ok ${t}`);
    });
  }
  await withUser(async id => {
    const c = await prisma.$transaction(async tx => { await saveProfile(tx, id, 'CAREGIVER', samples.CAREGIVER); return tx.caregiver.findUniqueOrThrow({where: {userId: id}}); });
    assert.equal(c.experienceYears, 3); assert.equal(Number(c.height), 160.5); assert.equal(c.weight, null);
    console.log('ok number fields (blank -> null)');
  });
  await withUser(async id => {
    await prisma.$transaction(tx => saveProfile(tx, id, 'PROVIDER_FACILITY', samples.PROVIDER_FACILITY));
    await prisma.$transaction(tx => saveProfile(tx, id, 'CLIENT_FACILITY', samples.CLIENT_FACILITY));
    const s = await profileSummary(id);
    assert.deepEqual(s.profiles, ['PROVIDER_FACILITY', 'CLIENT_FACILITY']);
    assert.equal(await prisma.institution.count({where: {userId: id}}), 1);
    assert.equal(s.institution?.address, 'ที่อยู่ใหม่');
    console.log('ok facility both sides share one Institution');
  });
  await assert.rejects(withUser(id => prisma.$transaction(tx => saveProfile(tx, id, 'PROVIDER_FACILITY', {institution: {}}))));
  console.log('ok facility without name is rejected');
}

main().then(() => prisma.$disconnect(), async e => { console.error(e); await prisma.$disconnect(); process.exit(1); });
