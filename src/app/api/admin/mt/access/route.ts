import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';

const accessSchema = z
  .object({
    action: z.enum(['grant', 'revoke']),
    test_id: z.string().uuid(),
    email: z.string().trim().email(),
  })
  .strict();

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = accessSchema.parse(await request.json());
    const db = getMtServiceDb();

    const { data: student } = await db
      .from('mt_student_profiles')
      .select('student_id, email')
      .ilike('email', body.email)
      .maybeSingle();

    if (!student) {
      throw new MtApiError(
        'STUDENT_NOT_FOUND',
        'No student has signed in with that Google email yet. Ask the student to sign in once first.',
        404
      );
    }

    if (body.action === 'grant') {
      const { error } = await db.from('mt_access').upsert(
        {
          student_id: student.student_id as string,
          test_id: body.test_id,
          granted_at: new Date().toISOString(),
          revoked_at: null,
        },
        { onConflict: 'student_id,test_id' }
      );
      if (error) throw new MtApiError('DB_ERROR', error.message, 500);
      await writeMtAuditLog(admin.userId, 'grant_test_access', 'mt_access', body.test_id, {
        student_id: student.student_id,
        email: body.email,
      });
      return NextResponse.json({ ok: true, message: `Access granted to ${body.email}.` });
    }

    const { error } = await db
      .from('mt_access')
      .update({ revoked_at: new Date().toISOString() })
      .eq('student_id', student.student_id as string)
      .eq('test_id', body.test_id);

    if (error) throw new MtApiError('DB_ERROR', error.message, 500);
    await writeMtAuditLog(admin.userId, 'revoke_test_access', 'mt_access', body.test_id, {
      student_id: student.student_id,
      email: body.email,
    });
    return NextResponse.json({ ok: true, message: `Access revoked for ${body.email}.` });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
