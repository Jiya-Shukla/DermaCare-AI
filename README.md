🧴 DermaCare AI

DermaCare AI is a management system for skin clinics with built-in AI help. It brings clinic staff and patients onto one platform, each with their own password-protected portal.

📌 About the Project
✳️Built as a hospital management system focused on skin problems.
✳️Includes an AI Assistant that responds to users' skin-related queries.
✳️Lets users upload a skin photo and receive an AI response.
✳️Stores clinic data in a MySQL database.

✨ Key Features
🔐 Login
Separate access for staff and patients.
Each portal opens with a password.

🧑‍⚕️ Staff Portal
Dashboard for clinic staff.
Pages for managing clinic records.

🙋 Patient Portal
A personal dashboard for patients.
Quick access to the AI Assistant and Skin Photo Check.

🤖 AI Assistant
Type a question about a skin concern and get an answer.
Useful for basic awareness before visiting a doctor.

📷 Skin Photo Check
Upload a photo of the affected skin.
Get an AI-generated response about it.

🩺 Knowledge Base Topics
🔸Acne
🔸Dandruff
🔸Dry skin and chapped lips
🔸Eczema
🔸Fungal infection
🔸Melasma
🔸Post-inflammatory hyperpigmentation
🔸Psoriasis
🔸Rosacea
🔸Scabies
🔸Sunburn and sun allergy
🔸Vitiligo

🛠️ Tech Stack
Frontend: React with Vite
Backend: Node.js with Express
Database: MySQL (managed with MySQL Workbench)

🗂️ Project Structure
🔸backend/ – server, database connection and API routes
🔸routes/ – AI, authentication, patient portal and staff routes
🔸knowledge/ – skin condition notes
🔸medical-docs/ – reference documents
🔸database/ – setup.sql script
🔸frontend/ – React app
🔸src/components/ – shared layout and record pages
🔸src/pages/ – login, dashboards and AI pages

🚀 How to Run
Requirements
✳️Node.js
✳️MySQL Server and MySQL Workbench

Steps
⏩Clone the repository:
⏩git clone https://github.com/YOUR-USERNAME/DermaCare-AI.git
⏩cd DermaCare-AI
⏩Open database/setup.sql in MySQL Workbench and run it.

⏩Start the backend:
⏩npm install
⏩copy .env.example .env
⏩Fill in your own values in .env (use cp instead of copy on macOS or Linux), then run:

⏩node server.js
⏩In a second terminal, start the frontend from the project folder:

⏩cd frontend
⏩npm install
⏩npm run dev
⏩Open the address shown in the terminal (usually http://localhost:5173).

🔮 Future Scope
Online appointment reminders
Support for more skin conditions
Multilingual AI Assistant, including Hindi
Downloadable patient reports

⚠️ Medical Disclaimer
✳️This is a student project made for learning purposes.
✳️AI responses are not a medical diagnosis.
✳️Please consult a qualified dermatologist for any skin concern.
