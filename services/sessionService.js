import RefreshSession from '../Models/RefreshSession.js';
import User from '../Models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateRandomToken, hashToken } from '../utils/hashToken.js';
import { createTokenPair, verifyRefreshToken } from './tokenService.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

const CONCURRENT_GRACE_MS = 5000;

export const createRefreshSession = async ({ user, req }) => {
  const sessionId = generateRandomToken(16);
  const { accessToken, refreshToken, refreshTokenHash } = createTokenPair({ user, sessionId });

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshSession.create({
    userId: user._id,
    sessionId,
    refreshTokenHash,
    expiresAt,
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
  });

  return { sessionId, accessToken, refreshToken };
};

export const rotateRefreshSession = async ({ rawRefreshToken, req }) => {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token missing. Please log in again.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const session = await RefreshSession.findOne({ sessionId: decoded.sid });
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    throw new ApiError(401, 'Session has expired or been revoked.');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const user = await User.findById(session.userId);
  if (!user || !user.isActive || user.accountStatus === 'SUSPENDED') {
    throw new ApiError(403, 'User account is suspended or inactive.');
  }

  // Concurrent refresh protection: if same token arrived within 5s of rotation, issue fresh access token without revoking
  if (
    session.previousTokenHash === incomingHash &&
    session.rotatedAt &&
    Date.now() - session.rotatedAt.getTime() < CONCURRENT_GRACE_MS
  ) {
    const { accessToken } = createTokenPair({ user, sessionId: session.sessionId });
    return { user, accessToken, refreshToken: null, concurrentGrace: true };
  }

  // Reuse detection: previously rotated or forged token outside grace window -> revoke entire session
  if (session.refreshTokenHash !== incomingHash) {
    session.revokedAt = new Date();
    session.revokeReason = 'REFRESH_TOKEN_REUSE_DETECTED';
    await session.save();
    logSecurityEvent('REFRESH_TOKEN_REUSE_DETECTED', {
      userId: session.userId.toString(),
      sessionId: session.sessionId,
    });
    throw new ApiError(401, 'Security alert: refresh token reuse detected. Please log in again.');
  }

  // Normal rotation
  const { accessToken, refreshToken, refreshTokenHash } = createTokenPair({
    user,
    sessionId: session.sessionId,
  });

  session.previousTokenHash = session.refreshTokenHash;
  session.refreshTokenHash = refreshTokenHash;
  session.rotatedAt = new Date();
  session.lastUsedAt = new Date();
  await session.save();

  return { user, accessToken, refreshToken, concurrentGrace: false };
};

export const revokeSessionByToken = async (rawRefreshToken) => {
  if (!rawRefreshToken) return;
  try {
    const decoded = verifyRefreshToken(rawRefreshToken);
    await RefreshSession.findOneAndUpdate(
      { sessionId: decoded.sid, revokedAt: null },
      { revokedAt: new Date(), revokeReason: 'USER_LOGOUT' }
    );
  } catch {
    // Ignore already expired token on logout
  }
};

export const revokeAllUserSessions = async (userId) => {
  await RefreshSession.updateMany(
    { userId, revokedAt: null },
    { revokedAt: new Date(), revokeReason: 'LOGOUT_ALL_DEVICES' }
  );
};
