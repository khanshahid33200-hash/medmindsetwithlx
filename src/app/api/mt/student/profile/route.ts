import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const updateProfileSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Enter your full name.').max(100).optional(),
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
    dob: z
      .string()
      .trim()
      .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use YYYY-MM-DD format.')
      .optional()
      .nullable(),
    gender: z.enum(['', 'Male', 'Female', 'Other', 'Prefer not to say']).optional().nullable(),
    state: z.string().trim().max(60).optional().nullable(),
    city: z.string().trim().max(60).optional().nullable(),
  })
  .strict();

export async function GET() {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`profile_get:${student.studentId}`, 60, MT_RATE_LIMITS.publicList, {
      skipDb: true,
    });
    const db = getMtServiceDb();
    const fallbackCode = `LX-${student.studentId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;

    const { data: profile, error } = await db
      .from('mt_student_profiles')
      .select(
        'student_id, student_code, email, full_name, avatar_url, nickname, phone, dob, gender, state, city, created_at'
      )
      .eq('student_id', student.studentId)
      .maybeSingle();

    if (!error && profile) {
      return NextResponse.json({
        profile: {
          ...profile,
          student_code: profile.student_code || fallbackCode,
        },
      });
    }

    const { data: baseProfile } = await db
      .from('mt_student_profiles')
      .select('student_id, email, full_name, avatar_url, nickname, phone, created_at')
      .eq('student_id', student.studentId)
      .maybeSingle();

    return NextResponse.json({
      profile: {
        student_id: student.studentId,
        student_code: fallbackCode,
        email: baseProfile?.email ?? student.email,
        full_name: baseProfile?.full_name ?? student.fullName,
        avatar_url: baseProfile?.avatar_url ?? student.avatarUrl,
        nickname: baseProfile?.nickname ?? null,
        phone: baseProfile?.phone ?? null,
        dob: null,
        gender: null,
        state: null,
        city: null,
        created_at: baseProfile?.created_at ?? new Date().toISOString(),
      },
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`profile_patch:${student.studentId}`, 60, MT_RATE_LIMITS.paymentsStatus, {
      skipDb: true,
    });
    const body = updateProfileSchema.parse(await request.json());
    const db = getMtServiceDb();
    const studentCode = `LX-${student.studentId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;

    const payload: Record<string, unknown> = {
      student_id: student.studentId,
      email: student.email,
      full_name: body.full_name ? body.full_name : student.fullName,
      avatar_url: student.avatarUrl,
      student_code: studentCode,
    };
    if (body.nickname !== undefined) payload.nickname = body.nickname || null;
    if (body.phone !== undefined) payload.phone = body.phone || null;
    if (body.dob !== undefined) payload.dob = body.dob || null;
    if (body.gender !== undefined) payload.gender = body.gender || null;
    if (body.state !== undefined) payload.state = body.state || null;
    if (body.city !== undefined) payload.city = body.city || null;

    const { data, error } = await db
      .from('mt_student_profiles')
      .upsert(payload, { onConflict: 'student_id' })
      .select(
        'student_id, student_code, email, full_name, avatar_url, nickname, phone, dob, gender, state, city, created_at'
      )
      .single();

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    return NextResponse.json({ profile: data });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
