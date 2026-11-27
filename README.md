# Talking About Talking — IIIT-H counselling survey

Anonymous survey form for the Service Design project. Hosted on Vercel, responses saved to Google Sheets.

- `index.html`: the survey (questions are in the `Q` list near the bottom)
- `api/submit.js`: forwards each response to the Google Sheet
- `apps-script.gs`: code to paste into the Google Sheet's Apps Script editor

Environment variable needed in Vercel: `SHEET_WEBHOOK_URL` = your Apps Script web app URL (ends in `/exec`).

Sheet connection updated.
