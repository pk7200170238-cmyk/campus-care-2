# Campus Care website

A Node.js (data saved in a JSON file) website for a college health and wellbeing service.

## Run it
1. Install Node.js 18 or newer (no database to install; data is saved in `data.json`).
2. In this folder, run: `npm install`
3. Set a staff password, then start the server:
   - Windows (PowerShell): `$env:ADMIN_PASSWORD="your-long-password"; npm start`
   - macOS/Linux: `ADMIN_PASSWORD="your-long-password" npm start`
4. Open http://localhost:3000 (site) and http://localhost:3000/admin (staff dashboard; user: `admin`).

## Before going live
- Edit `public/index.html`: clinic hours, address, phone and email in the footer.
- Deploy to Render, Railway or a college server and use HTTPS (Basic auth is only safe over HTTPS).
- Back up `data.json` regularly and decide who may access it.
- This site is not a crisis service. Keep the 112 and Tele-MANAS 14416 bar visible.

## Files
- `server.js` – web server, API routes, JSON file storage, admin login
- `public/` – the student-facing site (`index.html`, `app.js`)
- `private/` – staff dashboard, served only after login
