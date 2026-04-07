# Calendar Notes (React + HTML/CSS/JS only)

This project is a **calendar with notes** built using **React** but running directly from the browser using:

- `index.html` + `styles.css` + `app.js`
- React + ReactDOM via CDN
- No Vite / CRA / Webpack

## How to run (Cursor / Windows)

From the `calendar-react` folder:

```powershell
cd C:\Users\HP\Downloads\sweproject\calendar-react
python -m http.server 5173
```

Then open:

- `http://localhost:5173/`

## Features

- Month view and Week view
- Select a date range (Month view)
- Add / edit / delete notes for any date
- Notes persist using `localStorage`

## Notes storage

Notes are stored in the browser at:

- `localStorage` key: `calendarNotes.v2`
- Date format used as keys: `YYYY-MM-DD`

