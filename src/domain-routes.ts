import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from './db';
import { authenticate, requirePermission } from './auth';

type EntitySpec = { path: string; delegate: string; fields: string[] };
const entities: EntitySpec[] = [
  { path: 'caregivers', delegate: 'caregiver', fields: ['userId', 'alias', 'tel', 'experienceYears', 'address', 'height', 'weight', 'gender'] },
  { path: 'guardians', delegate: 'guardian', fields: ['userId', 'tel', 'alias'] },
  { path: 'institutions', delegate: 'institution', fields: ['userId', 'institutionName', 'institutionType', 'address', 'tel', 'licenseNumber'] },
  { path: 'institution-providers', delegate: 'institutionProvider', fields: ['institutionId', 'servicesOffered', 'capacity'] },
  { path: 'institution-clients', delegate: 'institutionClient', fields: ['institutionId', 'certificationNeeded', 'skillsNeeded', 'workTypeNeeded'] },
  { path: 'clients', delegate: 'client', fields: ['guardianId', 'institutionId'] },
  { path: 'patients', delegate: 'patient', fields: ['guardianId', 'institutionId', 'alias', 'gender', 'weight', 'height', 'careLocation'] },
  { path: 'schools', delegate: 'school', fields: ['schoolName'] },
  { path: 'certifications', delegate: 'certification', fields: ['certificateType', 'picturePath', 'certificateDate', 'caregiverId', 'schoolId'] },
  { path: 'guarantors', delegate: 'guarantors', fields: ['caregiverId', 'relationship', 'fullname', 'tel'] },
  { path: 'categories', delegate: 'category', fields: ['categoryName'] },
  { path: 'diseases', delegate: 'disease', fields: ['diseaseName', 'patientId'] },
  { path: 'skills', delegate: 'skills', fields: ['skillName', 'caregiverId'] },
  { path: 'work-schedules', delegate: 'workSchedule', fields: ['timeActive', 'dayActive', 'scheduleStatus', 'caregiverId'] },
  { path: 'matching-requests', delegate: 'matchingRequest', fields: ['patientId', 'matchScore', 'matchStatus'] },
  { path: 'matching-request-details', delegate: 'matchingRequestDetail', fields: ['matchingRequestId', 'caregiverId', 'patientNeedId', 'skillId', 'workScheduleId', 'patientQuestionId', 'caregiverQuestionId'] },
  { path: 'patient-needs', delegate: 'patientNeed', fields: ['patientId', 'mandatoryLevel', 'optionService', 'needStatus', 'scheduleRequest'] },
  { path: 'patient-questions', delegate: 'patientQuestion', fields: ['patientId', 'patientQuestion', 'patientChoice'] },
  { path: 'caregiver-questions', delegate: 'caregiverQuestion', fields: ['caregiverId', 'caregiverQuestion', 'caregiverChoice'] },
  { path: 'engagements', delegate: 'engagement', fields: ['completePercent', 'views', 'mediaId'] },
  { path: 'contracts', delegate: 'contract', fields: ['matchingRequestId', 'clientId', 'caregiverId', 'workDate', 'status', 'duration', 'wagePerDay', 'address'] },
  { path: 'payments', delegate: 'payment', fields: ['amount', 'paymentStatus'] },
  { path: 'receipts', delegate: 'receipt', fields: ['guardianId', 'institutionId', 'paymentId', 'serviceFee', 'dateStart', 'dateEnd'] },
  { path: 'media', delegate: 'media', fields: ['mediaName', 'duration', 'caregiverId', 'categoryId', 'templateId'] },
  { path: 'templates', delegate: 'templates', fields: ['templateName', 'fileLocation'] },
  { path: 'transcripts', delegate: 'transcript', fields: ['caregiverId', 'gpa', 'totalCredit', 'academicYear', 'academyName'] },
  { path: 'transcript-details', delegate: 'transcriptDetail', fields: ['transcriptId', 'subjectName', 'grade', 'credit'] },
  { path: 'chat-queries', delegate: 'chatQuery', fields: ['userId', 'chatText'] },
];

const router = Router();
router.use(authenticate, requirePermission('domain.manage'));

function bodyFields(body: unknown, allowed: string[]) {
  const input = z.record(z.unknown()).parse(body);
  const unknown = Object.keys(input).filter((key) => !allowed.includes(key));
  if (unknown.length) {
    throw new z.ZodError([{ code: 'unrecognized_keys', keys: unknown, path: [], message: `Unsupported fields: ${unknown.join(', ')}` }]);
  }
  return input;
}

function wrap(fn: (req: Request, res: Response) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => Promise.resolve(fn(req, res)).catch(next);
}

for (const entity of entities) {
  const model = (prisma as unknown as Record<string, any>)[entity.delegate];
  router.get(`/${entity.path}`, wrap(async (req, res) => {
    const page = z.coerce.number().int().min(1).default(1).parse(req.query.page);
    const limit = z.coerce.number().int().min(1).max(100).default(25).parse(req.query.limit);
    const [items, total] = await Promise.all([
      model.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { id: 'asc' } }),
      model.count(),
    ]);
    return res.json({ success: true, data: { items, total, page, limit } });
  }));
  router.get(`/${entity.path}/:id`, wrap(async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const item = await model.findUnique({ where: { id } });
    if (!item) return res.status(404).json({ success: false, message: 'Resource not found' });
    return res.json({ success: true, data: item });
  }));
  router.post(`/${entity.path}`, wrap(async (req, res) => {
    const data = bodyFields(req.body, entity.fields);
    const item = await model.create({ data });
    return res.status(201).json({ success: true, data: item });
  }));
  router.patch(`/${entity.path}/:id`, wrap(async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const data = bodyFields(req.body, entity.fields);
    if (!Object.keys(data).length) return res.status(400).json({ success: false, message: 'Provide at least one field to update' });
    const item = await model.update({ where: { id }, data });
    return res.json({ success: true, data: item });
  }));
  router.delete(`/${entity.path}/:id`, wrap(async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    await model.delete({ where: { id } });
    return res.status(204).end();
  }));
}

export default router;
