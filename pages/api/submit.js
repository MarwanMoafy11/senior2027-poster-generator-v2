import { Readable } from 'stream';
import { getDrive, getSheets } from '../../lib/google';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '8mb',
    },
  },
};

const ALLOWED_DEPARTMENTS = ['Software Engineering', 'Data science', 'Networks and cybersecurity'];
const SHEET_NAME = process.env.GOOGLE_SHEET_NAME || 'Gallery';
const HEADER = ['Student ID', 'Name', 'Department', 'Quote', 'Image URL', 'File ID', 'Time'];

function bufferToStream(buffer) {
  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);
  return stream;
}

async function ensureHeader(sheets, spreadsheetId) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEET_NAME}!A1:G1`,
  });
  const row = res.data.values && res.data.values[0];
  if (!row || row.join('|') !== HEADER.join('|')) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${SHEET_NAME}!A1:G1`,
      valueInputOption: 'RAW',
      requestBody: { values: [HEADER] },
    });
  }
}

// Returns the existing row (1-indexed sheet row number + cell values) for a
// student ID, so a resubmission overwrites their previous entry instead of
// creating a duplicate row.
async function findExistingRow(sheets, spreadsheetId, studentId) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEET_NAME}!A:G`,
  });

  const rows = res.data.values || [];

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === studentId) {
      return {
        rowIndex: i + 1,
        row: rows[i],
      };
    }
  }

  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
  studentId,
  fullName,
  department,
  template,
  quote,
  imageDataUrl,
} = req.body || {};

  if (!studentId || !fullName || !department || !imageDataUrl) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (!ALLOWED_DEPARTMENTS.includes(department)) {
    return res.status(400).json({ error: 'Invalid department' });
  }

  const cleanId = String(studentId).trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) {
    return res.status(400).json({ error: 'Invalid student ID' });
  }

  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!folderId || !spreadsheetId) {
    return res.status(500).json({ error: 'Server is missing Google Drive/Sheets configuration.' });
  }

  try {
    const commaIndex = imageDataUrl.indexOf(',');
    const base64 = commaIndex >= 0 ? imageDataUrl.slice(commaIndex + 1) : imageDataUrl;
    const buffer = Buffer.from(base64, 'base64');

    const drive = getDrive();
    const sheets = getSheets();

    await ensureHeader(sheets, spreadsheetId);
    const existing = await findExistingRow(sheets, spreadsheetId, cleanId);

    // If this student submitted before, remove their old photo from Drive
    // first so resubmitting doesn't pile up duplicate files.
  if (existing && existing.row[5]) {
  try {
    await drive.files.delete({
      fileId: existing.row[5],
    });
  } catch (e) {}
}

    const safeName = String(fullName).trim().replace(/\s+/g, '_');
    const fileName = `${cleanId}_${safeName}.jpg`;

    const createRes = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: [folderId],
      },
      media: {
        mimeType: 'image/jpeg',
        body: bufferToStream(buffer),
      },
      fields: 'id',
    });
    const fileId = createRes.data.id;

    // Make the file viewable via link so the gallery can display it without
    // needing every visitor to be signed into the same Google account.
    await drive.permissions.create({
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
    });

    const photoUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
    const ts = Date.now();
const rowValues = [
  cleanId,
  String(fullName).trim(),
  department,
  quote || '',
  photoUrl,
  fileId,
  new Date(ts).toISOString(),
];

    if (existing) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${SHEET_NAME}!A${existing.rowIndex}:G${existing.rowIndex}`,
        valueInputOption: 'RAW',
        requestBody: { values: [rowValues] },
      });
    } else {
      await sheets.spreadsheets.values.append({
        spreadsheetId,
       range: `${SHEET_NAME}!A:G`,
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values: [rowValues] },
      });
    }

    return res.status(200).json({ ok: true, photoUrl });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to save your poster. Please try again.' });
  }
}
