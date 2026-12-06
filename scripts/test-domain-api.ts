import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const baseUrl = `http://127.0.0.1:${process.env.API_PORT ?? '4000'}/api/v1/domain`;
const resources = [
  'caregivers', 'guardians', 'institutions', 'clients', 'patients', 'schools',
  'certifications', 'guarantors', 'categories', 'diseases', 'skills',
  'work-schedules', 'matching-requests', 'matching-request-details',
  'patient-needs', 'patient-questions', 'caregiver-questions', 'engagements',
  'contracts', 'payments', 'receipts', 'media', 'templates', 'transcripts',
  'transcript-details', 'chat-queries',
];

async function main() {
  const role = await prisma.role.findUnique({
    where: { code: 'SUPER_ADMIN' },
    include: { permissions: { include: { permission: true } } },
  });
  if (!role?.permissions.some((item) => item.permission.code === 'domain.manage' && item.permission.isActive)) {
    throw new Error('Missing domain.manage permission. Run npm run db:seed first.');
  }
  const user = await prisma.user.create({
    data: {
      lineUserId: `domain-api-smoke-${randomUUID()}`,
      primaryRoleId: role.id,
      roles: { create: { roleId: role.id, assignedBy: 'system:domain-api-smoke' } },
    },
  });
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET!, { expiresIn: '5m' });
  let categoryId: string | undefined;

  async function request(path: string, init: RequestInit = {}, authenticated = true) {
    const headers = new Headers(init.headers);
    if (authenticated) headers.set('authorization', `Bearer ${token}`);
    if (init.body) headers.set('content-type', 'application/json');
    return fetch(`${baseUrl}${path}`, { ...init, headers });
  }

  function expect(condition: boolean, message: string) {
    if (!condition) throw new Error(message);
  }

  try {
    for (const resource of resources) {
      const response = await request(`/${resource}`, {}, false);
      expect(response.status === 401, `Unauthenticated GET /${resource} returned ${response.status}, expected 401.`);
    }

    const label = `api-smoke-${randomUUID()}`;
    let response = await request('/categories', {
      method: 'POST',
      body: JSON.stringify({ categoryName: label }),
    });
    expect(response.status === 201, `Category create returned ${response.status}.`);
    let result = await response.json() as { data?: { id?: string; categoryName?: string } };
    categoryId = result.data?.id;
    expect(typeof categoryId === 'string', 'Category create response did not include an ID.');

    response = await request(`/categories/${categoryId}`);
    expect(response.status === 200, `Category read returned ${response.status}.`);
    result = await response.json() as { data?: { categoryName?: string } };
    expect(result.data?.categoryName === label, 'Category read returned unexpected data.');

    const updatedLabel = `${label}-updated`;
    response = await request(`/categories/${categoryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ categoryName: updatedLabel }),
    });
    expect(response.status === 200, `Category update returned ${response.status}.`);

    response = await request(`/categories/${categoryId}`, { method: 'DELETE' });
    expect(response.status === 204, `Category delete returned ${response.status}.`);
    categoryId = undefined;
    console.log(`Verified auth on ${resources.length} resources and category create/read/update/delete.`);
  } finally {
    if (categoryId) await prisma.category.deleteMany({ where: { id: categoryId } });
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Domain API verification failed.');
  process.exitCode = 1;
});
