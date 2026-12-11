import { OAuth2Client } from 'google-auth-library';
import { ApiError } from '../utils/ApiError.js';

let oauthClient = null;

const getClient = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new ApiError(
      503,
      'Google Sign-In is not configured on the server yet. Set GOOGLE_CLIENT_ID in server/.env.'
    );
  }
  if (!oauthClient || oauthClient._clientId !== clientId) {
    oauthClient = new OAuth2Client(clientId);
  }
  return { client: oauthClient, clientId };
};

export const verifyGoogleIdToken = async (idToken, verifierOverride = null) => {
  if (!idToken || typeof idToken !== 'string') {
    throw new ApiError(400, 'Google ID token is required.');
  }

  let payload;
  if (typeof verifierOverride === 'function') {
    try {
      payload = await verifierOverride(idToken);
    } catch {
      throw new ApiError(401, 'Invalid or expired Google ID token.');
    }
  } else {
    const { client, clientId } = getClient();
    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new ApiError(401, 'Invalid or expired Google ID token.');
    }
  }

  if (!payload || !payload.sub || !payload.email) {
    throw new ApiError(401, 'Google ID token payload is incomplete.');
  }

  const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
  if (payload.iss && !validIssuers.includes(payload.iss)) {
    throw new ApiError(401, 'Untrusted Google token issuer.');
  }

  if (!payload.email_verified) {
    throw new ApiError(403, 'Google account email must be verified.');
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture || '',
  };
};
