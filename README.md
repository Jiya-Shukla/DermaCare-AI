# Skin Clinic ERP  (React + Node.js + MySQL + Gemini AI)

## Folders
- database/setup.sql  -> run once in MySQL Workbench
- backend/            -> API (port 5000)
- frontend/           -> website (port 5173)

## Run (3 terminals are NOT needed, only 2)
1. MySQL Workbench: run database/setup.sql
2. Backend:
     cd backend
     copy .env.example .env      (then open .env: set DB_PASSWORD and GEMINI_API_KEY)
     npm install
     npm start
3. Frontend (new terminal):
     cd frontend
     npm install
     npm run dev
4. Open http://localhost:5173

## Logins
- Staff:   staff1 / staff123
- Patient: rahul  / patient123
