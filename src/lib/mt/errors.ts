import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class MtApiError extends Error {
  code: string;
  status: number;
  headers?: Record<string, string>;

  constructor(code: string, message: string, status: number, headers?: Record<string, string>) {
    super(message);
    this.code = code;
    this.status = status;
    this.headers = headers;
  }
}

export function mtErrorResponse(
  code: string,
  message: string,
  status: number,
  headers?: Record<string, string>
) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers }
  );
}

export function handleMtRouteError(err: unknown) {
  if (err instanceof MtApiError) {
    return mtErrorResponse(err.code, err.message, err.status, err.headers);
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const path = first?.path?.length ? `${first.path.join('.')}: ` : '';
    return mtErrorResponse(
      'VALIDATION_ERROR',
      `${path}${first?.message || 'Invalid request payload.'}`,
      400
    );
  }
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  console.error(JSON.stringify({ event: 'mt_api_error', message }));
  return mtErrorResponse('INTERNAL_ERROR', 'Something went wrong. Please try again.', 500);
}
