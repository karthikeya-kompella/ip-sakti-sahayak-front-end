# IP-SAKTI Sahayak — Frontend (v1)

The first version of the web app for **IP-SAKTI Sahayak**, a multilingual
assistant for Ayurvedic IP and regulatory questions.

> **Superseded** by [ip-sakti-frontend](https://github.com/karthikeya-kompella/ip-sakti-frontend),
> which adds a landing page, admin panel and document uploads.
> Backend: [ip-sakti](https://github.com/karthikeya-kompella/ip-sakti)

---

## Features

- Register and log in (JWT)
- Ask a question in one jurisdiction — answer with citation cards
- Compare a question across several jurisdictions (multi-select)
- Protected workspace; redirects to login when signed out

## Tech Stack

| | |
|---|---|
| Framework | React 18 + Vite |
| Routing | React Router |
| Styling | Plain CSS |
| API | `fetch` to the FastAPI backend |

## Getting Started

```bash
git clone https://github.com/karthikeya-kompella/ip-sakti-sahayak-front-end.git
cd ip-sakti-sahayak-front-end
npm install
npm run dev
```

Open http://localhost:5173. The API address is set in `src/api.js`
(`http://127.0.0.1:8000` by default); start the backend first.

## Structure

```
src/
├── App.jsx     pages: login, register, workspace (ask / compare), routing
├── api.js      calls to /api/v1/auth, /regimes, /query, /query/compare
├── index.css
└── main.jsx
```

## Author

**Karthikeya Kompella** — [GitHub](https://github.com/karthikeya-kompella) ·
[LinkedIn](https://www.linkedin.com/in/karthikeyakompella/)
