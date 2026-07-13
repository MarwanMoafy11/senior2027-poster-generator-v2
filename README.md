# Senior 2027 — Poster Generator
test

A small Next.js site, built to work like the FCAI CU poster generator: students upload a portrait,
drop it into a circular photo slot on a chosen design, add their name/ID/department, and submit
their poster to a shared class gallery grouped by department.

You supply the actual design artwork (the flat poster images) — the site only places the
student's photo, name, and department onto whichever design they pick.

## How it works

1. A student picks one of the designs (you provide these as image files).
2. If they don't already have a graduation-style photo, they open the "Need a graduation photo?"
   panel, copy the prompt, and use it with **ChatGPT** on a normal photo of themselves.
3. They upload that photo here. It gets clipped into the circular photo slot on the chosen design,
   with drag-to-reposition and a zoom slider.
4. They fill in Student ID, Full name, and Department (Software / Data science / Networks and
   cybersecurity), click **Generate poster**, then either **Download PNG** or
   **Submit to class gallery**.
5. The **Class gallery** tab shows everyone's submitted posters, filterable by department.
   Resubmitting with the same Student ID replaces that person's previous poster.

## 1. Add your own designs

Put your design images in `public/templates/` (JPG or PNG, ideally 1080×1350 — a 4:5 Instagram
portrait ratio). Three placeholder designs are already there so the site runs out of the box;
replace them with your real artwork using the same filenames, or add new files and update the
config below.

Then edit `public/templates/templates.json` — one entry per design:

```json
{
  "id": "design-1",
  "name": "Design 1",
  "file": "/templates/design-1.jpg",
  "canvasWidth": 1080,
  "canvasHeight": 1350,
  "circle": { "cx": 540, "cy": 610, "r": 320 },
  "namePos": { "x": 540, "y": 1010, "fontSize": 40, "color": "#ffffff" },
  "deptPos": { "x": 540, "y": 1050, "fontSize": 24, "color": "#38e1ff" }
}
```

- `circle` is the center (`cx`, `cy`) and radius (`r`) of the empty photo slot on your design,
  in pixels, measured on the image at its full `canvasWidth` × `canvasHeight` size. Open your
  design in any image editor (Photoshop, Figma, even Preview/Paint) to read off these pixel
  coordinates.
- `namePos` / `deptPos` are optional — include them if you want the student's name and/or
  department printed on the poster, with the position, font size, and color you want. Omit either
  one entirely if your design doesn't have room for it.
- Add or remove entries in the array for however many designs you want students to choose from —
  it isn't limited to three.

Run it locally to check the placement:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, upload a test photo, and adjust the `circle`/`namePos`/`deptPos`
numbers until the photo and text land correctly on each design.

## 2. Departments

The three departments (Software, Data science, Networks and cybersecurity) are defined in one
place: the `DEPARTMENTS` array near the top of `pages/index.js`, and the matching
`ALLOWED_DEPARTMENTS` array in `pages/api/submit.js`. Edit both if you ever need to change or add
departments — keep the two lists identical.

## 3. Set up Google Drive + Google Sheets storage

Submissions now go straight into a Google Drive folder (the photos) and a Google Sheet (everyone's
data) — both owned by your own Google account, not a third-party database. This takes about
10 minutes, one time.

### 3.1 Create the Drive folder and the Sheet

1. In [Google Drive](https://drive.google.com), create a folder for the posters (e.g. "Senior 2027
   Posters"). Open it and copy the **folder ID** from the URL:
   `https://drive.google.com/drive/folders/`**`THIS_PART_IS_THE_FOLDER_ID`**
2. In [Google Sheets](https://sheets.google.com), create a blank spreadsheet (e.g. "Senior 2027
   Submissions"). Copy the **spreadsheet ID** from its URL:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART_IS_THE_SHEET_ID`**`/edit`
   You don't need to add headers yourself — the site adds them automatically the first time
   someone submits.

### 3.2 Create a Google Cloud project and OAuth credentials

The app needs permission to act as *you* (your own account) so it can write into that folder and
sheet — not a separate service account, since those don't have storage quota on a personal Drive.

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a new project
   (top-left project selector → **New Project**).
2. Go to **APIs & Services → Library**, search for and enable:
   - **Google Drive API**
   - **Google Sheets API**
3. Go to **APIs & Services → OAuth consent screen**:
   - User type: **External**
   - Fill in app name (e.g. "Senior 2027 Poster Generator"), your email as support/contact email
   - On the Scopes step, add: `https://www.googleapis.com/auth/drive` and
     `https://www.googleapis.com/auth/spreadsheets`
   - On the Test users step, add your own Google account's email
   - Save
4. Still on the OAuth consent screen page, click **Publish app** to move it from "Testing" to
   "In production". This is important: Google only issues a refresh token that lasts 7 days while
   an app is in Testing; publishing makes it effectively permanent. Since only you will ever
   authorize this app, you can safely skip Google's full verification review — you'll just see an
   "unverified app" warning once, during the one-time step below, which is fine to click through.
5. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Desktop app**
   - Name it anything (e.g. "Poster Generator Script")
   - Click **Create**, then copy the **Client ID** and **Client Secret** it gives you.

### 3.3 Get a refresh token (one-time)

The easiest way is Google's own [OAuth Playground](https://developers.google.com/oauthplayground):

1. Open it, click the **gear icon** (top right) and check **"Use your own OAuth credentials"**.
   Paste in your Client ID and Client Secret from step 3.2.
2. In the left panel ("Step 1"), paste these two scopes into the input box and click **Authorize
   APIs**:
   ```
   https://www.googleapis.com/auth/drive
   https://www.googleapis.com/auth/spreadsheets
   ```
3. Sign in with the **same Google account** that owns the Drive folder and Sheet. You'll see an
   "unverified app" warning — click **Advanced → Go to [your app name] (unsafe)**, then **Allow**.
   This warning only appears because Google hasn't reviewed the app; it's expected and fine for a
   personal project like this.
4. Back on the Playground, click **"Exchange authorization code for tokens"** (Step 2). Copy the
   **Refresh token** shown — this is the one credential you'll reuse indefinitely.

### 3.4 Set environment variables

You'll need these 5 values. Add them in Vercel under **Project → Settings → Environment
Variables**, and also in a local `.env.local` file (same folder as `package.json`) if you want to
test submissions on your own machine:

```
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REFRESH_TOKEN=your-refresh-token
GOOGLE_DRIVE_FOLDER_ID=your-folder-id
GOOGLE_SHEET_ID=your-spreadsheet-id
```

(Optional: `GOOGLE_SHEET_NAME` if your sheet's tab isn't named "Sheet1".)

`.env.local` is already in `.gitignore` so it never gets committed or pushed to GitHub.

## 4. Deploying to Vercel

1. Push this project to a GitHub repository.
2. In [vercel.com](https://vercel.com), click **Add New → Project** and import that repository.
   Vercel detects Next.js automatically — no build settings to change.
3. Before deploying (or right after, then redeploy), add the 5 environment variables from section
   3.4 under **Project → Settings → Environment Variables**.
4. Deploy. Your site will be live at the `*.vercel.app` URL Vercel gives you.

Every submission now: uploads the poster image into your Drive folder, shares it as
"anyone with the link can view" (so the gallery can display it to visitors without them signing
into Google), and writes a row into your Sheet with the timestamp, student ID, name, department,
design used, and a link to the file. Resubmitting with the same student ID replaces both the old
Drive file and the old sheet row instead of creating duplicates.

## 5. Notes

- Student ID is only used to identify a submission for later updates — it isn't printed on the
  poster unless you add it to a template's config yourself.
- Uploaded photos never leave the student's browser until they click "Submit to class gallery" —
  "Generate" and "Download" are entirely local.
- Because file sharing is set to "anyone with the link," don't put anything in that Drive folder
  you wouldn't want a determined stranger to eventually stumble on the link to — it's not indexed
  or searchable, but it also isn't private.
- If you want moderation before posters go public, the simplest change is to have `/api/submit`
  write to a separate "pending" sheet tab and add a small admin view that copies approved rows
  into the main one — ask if you'd like that built in.
- If submissions suddenly start failing with an authorization error, your refresh token was likely
  revoked (e.g. you changed your Google account password). Repeat section 3.3 to get a new one and
  update the `GOOGLE_REFRESH_TOKEN` environment variable in Vercel.
