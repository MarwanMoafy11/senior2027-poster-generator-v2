import { google } from 'googleapis';

// This app authenticates as YOUR Google account (not each student's), using a
// one-time OAuth authorization that produced a long-lived refresh token. See
// README.md for how to generate GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET /
// GOOGLE_REFRESH_TOKEN. Every upload and sheet edit happens as your account,
// so it lands in the Drive folder and Sheet you already own.

function getOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      'Missing Google OAuth environment variables (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN).'
    );
  }

  const oAuth2Client = new google.auth.OAuth2(clientId, clientSecret);
  oAuth2Client.setCredentials({ refresh_token: refreshToken });
  return oAuth2Client;
}

export function getDrive() {
  return google.drive({ version: 'v3', auth: getOAuthClient() });
}

export function getSheets() {
  return google.sheets({ version: 'v4', auth: getOAuthClient() });
}
