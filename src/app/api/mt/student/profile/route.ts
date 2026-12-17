import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';

const updateProfileSchema = z
  .object({
    nickname: z
      .string()
      .trim()
      .max(40, 'Nickname must be 40 characters or fewer.')
      .optional()
      .nullable(),
    phone: z
      .string()
      .trim()
      .transform((v) => {
        const digits = v.replace(/\D/g, '');
        return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
      })
      .refine((v) => v === '' || /^[6-9]\d{9}$/.test(v), {
        message: 'Enter a valid 10-digit Indian mobile number.',
      })
      .optional()
      .nullable(),
  })
  .strict();

export async function GET() {
  try {
    const student = await requireStudent();
    const db = getMtServiceDb();

    const { data: profile } = await db
      .from('mt_student_profiles')
      .select('student_id, email, full_name, avatar_url, nickname, phone, consent_accepted_at')
      .eq('student_id', student.studentId)
      .maybeSingle();

    return NextResponse.json({
      profile: profile ?? {
        student_id: student.studentId,
        email: student.email,
        full_name: student.fullName,
        avatar_url: student.avatarUrl,
        nickname: null,
        phone: null,
        consent_accepted_at: null,
      },
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const student = await requireStudent();
    const body = updateProfileSchema.parse(await request.json());
    const db = getMtServiceDb();

    const { data, error } = await db
      .from('mt_student_profiles')
      .upsert(
        {
          student_id: student.studentId,
          email: student.email,
          full_name: student.fullName,
          avatar_url: student.avatarUrl,
          ...(body.nickname !== undefined ? { nickname: body.nickname || null } : {}),
          ...(body.phone !== undefined ? { phone: body.phone || null } : {}),
        },
        { onConflict: 'student_id' }
      )
      .select('student_id, email, full_name, avatar_url, nickname, phone')
      .single();

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    return NextResponse.json({ profile: data });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
