import { generateRandomToken } from '../utils/hashToken.js';

const parseDurationMs = (str, fallbackMs) => {
  if (!str) return fallbackMs;
  const match = String(str).match(/^(\d+)([smhd])$/);
  if (!match) return fallbackMs;
  const val = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return val * multipliers[unit];
};

const getCookieSecurity = () => {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax');
  const secure = isProd || sameSite === 'none';
  const domain = process.env.COOKIE_DOMAIN || undefined;
  return { sameSite, secure, domain };
};

export const setAuthCookies = (res, { accessToken, refreshToken, rememberMe = true }) => {
  const { sameSite, secure, domain } = getCookieSecurity();
  const accessMaxAge = parseDurationMs(process.env.ACCESS_TOKEN_EXPIRES_IN || '15m', 15 * 60 * 1000);
  const refreshMaxAge = parseDurationMs(
    process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
    7 * 24 * 60 * 60 * 1000
  );

  res.cookie('giftora_access', accessToken, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    ...(domain ? { domain } : {}),
    maxAge: accessMaxAge,
  });

  res.cookie('giftora_refresh', refreshToken, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/v1/auth',
    ...(domain ? { domain } : {}),
    ...(rememberMe ? { maxAge: refreshMaxAge } : {}),
  });
};

export const ensureCsrfCookie = (req, res) => {
  const existing = req.cookies?.giftora_csrf;
  if (existing) return existing;

  const { sameSite, secure, domain } = getCookieSecurity();
  const token = generateRandomToken(24);
  res.cookie('giftora_csrf', token, {
    httpOnly: false,
    secure,
    sameSite,
    path: '/',
    ...(domain ? { domain } : {}),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
};

export const clearAuthCookies = (res) => {
  const { sameSite, secure, domain } = getCookieSecurity();
  res.clearCookie('giftora_access', {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    ...(domain ? { domain } : {}),
  });
  res.clearCookie('giftora_refresh', {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/v1/auth',
    ...(domain ? { domain } : {}),
  });
};
