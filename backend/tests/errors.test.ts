import { describe, expect, it } from 'vitest';
import { Prisma } from '@prisma/client';
import { handleError, NotFoundError } from '@/src/lib/errors';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('Database error', { code, clientVersion: Prisma.prismaVersion.client });

describe('error responses', () => {
  it('keeps the status and message of app errors', () => {
    expect(handleError(new NotFoundError('Place not found'))).toEqual({ statusCode: 404, message: 'Place not found' });
  });

  it('answers a race for a unique row with a conflict instead of a server error', () => {
    expect(handleError(prismaError('P2002'))).toEqual({ statusCode: 409, message: 'This already exists' });
  });

  it('answers a row deleted by another request as not found', () => {
    expect(handleError(prismaError('P2025'))).toEqual({ statusCode: 404, message: 'Resource not found' });
  });

  it('never shows other database errors to the client', () => {
    const quiet = console.error;
    console.error = () => {};
    try {
      expect(handleError(prismaError('P1001'))).toEqual({ statusCode: 500, message: 'Internal server error' });
    } finally {
      console.error = quiet;
    }
  });
});
