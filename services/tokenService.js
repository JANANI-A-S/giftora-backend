import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../utils/generateToken.js';
import { generateRandomToken, hashToken } from '../utils/hashToken.js';

export const createTokenPair = ({ user, sessionId }) => {
  const tokenId = generateRandomToken(16);
  const accessToken = signAccessToken({
    userId: user._id,
    role: user.role,
    accountType: user.accountType || null,
    sessionId,
  });
  const refreshToken = signRefreshToken({
    userId: user._id,
    sessionId,
    tokenId,
  });

  return {
    accessToken,
    refreshToken,
    refreshTokenHash: hashToken(refreshToken),
  };
};

export { verifyAccessToken, verifyRefreshToken };
