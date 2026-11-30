// backend/src/auth/google-id-token.ts
// Google Identity Services-ийн ID token (JWT, RS256)-ийг шалгана. Нэмэлт dependency шаардахгүй:
// Google-ийн нийтийн JWKS-ийг татаж Node crypto-оор PEM болгоод, @nestjs/jwt-ээр гарын үсэг, aud, iss, exp-ийг шалгана.
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createPublicKey, type JsonWebKey } from 'crypto';

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS: [string, ...string[]] = ['accounts.google.com', 'https://accounts.google.com'];
const DEFAULT_JWKS_TTL_MS = 60 * 60 * 1000;

export type GoogleIdClaims = {
  sub: string;
  email: string;
  email_verified: boolean;
  given_name?: string;
  family_name?: string;
  picture?: string;
};

type Jwk = JsonWebKey & { kid: string };

let jwksCache: { keys: Map<string, string>; expiresAt: number } | null = null;

/** Google-ийн түлхүүрүүд (kid → PEM). Cache-Control max-age-аар кэшилнэ. */
async function googleKeys(forceRefresh = false): Promise<Map<string, string>> {
  if (!forceRefresh && jwksCache && Date.now() < jwksCache.expiresAt) return jwksCache.keys;

  const res = await fetch(GOOGLE_JWKS_URL);
  if (!res.ok) throw new UnauthorizedException('Google-ийн түлхүүрийг татаж чадсангүй. Дахин оролдоно уу.');
  const body = (await res.json()) as { keys: Jwk[] };

  const keys = new Map<string, string>();
  for (const jwk of body.keys) {
    const pem = createPublicKey({ key: jwk, format: 'jwk' }).export({ type: 'spki', format: 'pem' }).toString();
    keys.set(jwk.kid, pem);
  }
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1]);
  jwksCache = { keys, expiresAt: Date.now() + (Number.isFinite(maxAge) && maxAge > 0 ? maxAge * 1000 : DEFAULT_JWKS_TTL_MS) };
  return keys;
}

/**
 * ID token хүчинтэй, тухайн client-д зориулагдсан, и-мэйл нь Google-ээр баталгаажсан бол claims буцаана.
 * Бусад тохиолдолд UnauthorizedException.
 */
export async function verifyGoogleIdToken(jwt: JwtService, idToken: string, clientId: string): Promise<GoogleIdClaims> {
  const invalid = new UnauthorizedException('Google-ээр нэвтрэх баталгаажуулалт амжилтгүй боллоо. Дахин оролдоно уу.');

  const decoded = jwt.decode(idToken, { complete: true }) as { header?: { kid?: string; alg?: string } } | null;
  const kid = decoded?.header?.kid;
  if (!kid || decoded?.header?.alg !== 'RS256') throw invalid;

  // Google түлхүүрээ сэлгэдэг — танихгүй kid ирвэл кэшийг нэг удаа шинэчилнэ
  let pem = (await googleKeys()).get(kid);
  if (!pem) pem = (await googleKeys(true)).get(kid);
  if (!pem) throw invalid;

  let claims: GoogleIdClaims;
  try {
    claims = await jwt.verifyAsync<GoogleIdClaims>(idToken, {
      publicKey: pem,
      algorithms: ['RS256'],
      audience: clientId,
      issuer: GOOGLE_ISSUERS,
    });
  } catch {
    throw invalid;
  }

  // email_verified нь boolean эсвэл "true" string байж болно
  const verified = claims.email_verified === true || (claims.email_verified as unknown) === 'true';
  if (!claims.email || !verified) {
    throw new UnauthorizedException('Google бүртгэлийн и-мэйл баталгаажаагүй байна.');
  }
  return { ...claims, email_verified: true };
}
