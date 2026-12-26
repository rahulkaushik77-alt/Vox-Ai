// Sign-in (Firebase). It is switched on when server/.env has the four Firebase values.
import { createRemoteJWKSet, jwtVerify } from 'jose';

const googleKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export const signInRequired = () => Boolean(process.env.FIREBASE_PROJECT_ID);

// Throws unless the token was really issued by your Firebase project and has not expired.
export async function verifyToken(token, projectId = process.env.FIREBASE_PROJECT_ID, keys = googleKeys) {
  const { payload } = await jwtVerify(String(token || ''), keys, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  });
  if (!payload.sub) throw new Error('No user in token');
  return payload.sub;
}

// Stops anyone who is not signed in from using the AI features (and your Gemini quota).
export async function requireUser(req, res, next) {
  if (!signInRequired()) return next();
  try {
    await verifyToken(req.headers.authorization?.replace(/^Bearer /, ''));
    next();
  } catch (err) {
    console.warn('Sign-in check failed:', err.code || err.message);
    res.status(401).json({ error: 'Please log out and sign in again.' });
  }
}

// These Firebase values are meant to be public: the browser needs them.
export function publicConfig() {
  const env = process.env;
  return {
    firebase: signInRequired()
      ? { apiKey: env.FIREBASE_API_KEY, authDomain: env.FIREBASE_AUTH_DOMAIN, projectId: env.FIREBASE_PROJECT_ID, appId: env.FIREBASE_APP_ID }
      : null,
  };
}
