import jwt from 'jsonwebtoken';

const getAccessSecret = () => {
  const secret = process.env.ACCESS_TOKEN_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error('ACCESS_TOKEN_SECRET is not configured');
  return secret;
};

const getRefreshSecret = () => {
  const secret = process.env.REFRESH_TOKEN_SECRET;
  if (!secret) throw new Error('REFRESH_TOKEN_SECRET is not configured');
  return secret;
};

export const signAccessToken = ({ userId, role, accountType = null, sessionId }) => {
  return jwt.sign(
    {
      sub: String(userId),
      role,
      accountType: role === 'ADMIN' ? null : accountType,
      sid: sessionId,
    },
    getAccessSecret(),
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m' }
  );
};

export const signRefreshToken = ({ userId, sessionId, tokenId }) => {
  return jwt.sign(
    {
      sub: String(userId),
      sid: sessionId,
      jti: tokenId,
    },
    getRefreshSecret(),
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d' }
  );
};

export const signGoogleSetupToken = ({ googleId, email, name, picture }) => {
  return jwt.sign(
    {
      purpose: 'GOOGLE_ONBOARDING',
      googleId,
      email,
      name,
      picture: picture || '',
    },
    getAccessSecret(),
    { expiresIn: '15m' }
  );
};

export const verifyGoogleSetupToken = (token) => {
  const decoded = jwt.verify(token, getAccessSecret());
  if (decoded.purpose !== 'GOOGLE_ONBOARDING' || !decoded.googleId || !decoded.email) {
    throw new Error('Invalid Google onboarding token');
  }
  return decoded;
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret());
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret());
};
