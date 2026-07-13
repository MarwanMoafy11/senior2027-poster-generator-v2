import { getSheets } from '../../lib/google';

const SHEET_NAME = process.env.GOOGLE_SHEET_NAME || 'Gallery';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!spreadsheetId) {
    return res.status(500).json({ error: 'Server is missing Google Sheets configuration.' });
  }

  try {
    const sheets = getSheets();
    const result = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${SHEET_NAME}!A:G`,
    });

    const rows = result.data.values || [];
   const posters = rows
  .slice(1)
  .filter((r) => r && r[0] && r[4])
  .map((r) => ({
    studentId: r[0],
    fullName: r[1] || '',
    department: r[2] || '',
    quote: r[3] || '',
    photoUrl: r[4] || '',
    driveFileId: r[5] || '',
    ts: Date.parse(r[6]) || 0,
  }));

    const department = req.query.department;
    const filtered = department ? posters.filter((p) => p.department === department) : posters;
    filtered.sort((a, b) => b.ts - a.ts);

    return res.status(200).json({ posters: filtered });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to load the gallery.' });
  }
}
