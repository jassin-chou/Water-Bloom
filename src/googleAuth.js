import crypto from 'node:crypto';

let cachedToken = null;

function base64url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

export function isServiceAccountConfigured(serviceAccount) {
  return Boolean(
    serviceAccount?.project_id &&
      serviceAccount?.client_email &&
      serviceAccount?.private_key &&
      serviceAccount.private_key.includes('BEGIN PRIVATE KEY')
  );
}

export async function getAccessToken(serviceAccount, scopes) {
  const scope = Array.isArray(scopes) ? scopes.join(' ') : scopes;
  const now = Math.floor(Date.now() / 1000);

  if (cachedToken?.scope === scope && cachedToken.expiresAt > now + 60) {
    return cachedToken.accessToken;
  }

  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64url(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope,
      aud: serviceAccount.token_uri || 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600
    })
  );
  const unsignedJwt = `${header}.${claims}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signature = signer
    .sign(serviceAccount.private_key)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

  const response = await fetch(serviceAccount.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsignedJwt}.${signature}`
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Google token request failed: ${response.status} ${body}`);
  }

  const token = await response.json();
  cachedToken = {
    scope,
    accessToken: token.access_token,
    expiresAt: now + Number(token.expires_in || 3600)
  };

  return cachedToken.accessToken;
}
