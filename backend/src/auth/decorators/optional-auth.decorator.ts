import { SetMetadata } from '@nestjs/common';

/**
 * Optional authentication: if a valid Bearer token is present the JWT strategy runs as usual
 * (request.user is set); otherwise — no token, invalid/expired token, revoked session, etc. —
 * the request continues as a guest with request.user = null. Never rejects.
 * Services behind such routes MUST branch explicitly on a missing userId (never pass it to Prisma `where`).
 */
export const IS_OPTIONAL_AUTH_KEY = 'isOptionalAuth';
export const OptionalAuth = () => SetMetadata(IS_OPTIONAL_AUTH_KEY, true);
