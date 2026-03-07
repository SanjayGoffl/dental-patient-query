# TetherX - Dental OPD Management & Patient Query System

A comprehensive and modern Dental Outpatient Department (OPD) Management Application designed to bridge the gap between dental clinics and patients. It streamlines patient queries, appointment booking, medical records, and AI-powered consultations.

This project features a fully responsive **React (Vite)** frontend alongside a robust **Python (FastAPI)** backend, utilizing **Supabase** for secure authentication and PostgreSQL database management.

---

## 🌟 Key Features

### For Patients
- **Authentication:** Secure signup/login using Supabase Auth.
- **Patient Dashboard:** View upcoming appointments, recent records, active queries, and notifications at a glance.
- **AI Assistant:** A smart chat interface (with support for both a public AI and local Ollama model) to process reports, answer treatment queries, and provide basic dental health advice.
- **Appointments:** Seamless booking, tracking, and cancellation of dental appointments.
- **Medical Reports Upload:** Upload and view X-rays (OPG, CBCT, etc.) or lab tests using Supabase Storage.
- **Ask a Doctor:** Directly query doctors for complex questions that undergo a hierarchical review process (Triage -> Junior Resident -> Senior Resident -> Assistant Professor).

### For Doctors & Staff (Coming Soon / Extended Features)
- **Role-Based Access:** Separate dashboards for Doctors, Junior Residents, Senior Residents, and Admin.
- **Query Management:** Hierarchical query assignment allowing staff to answer patient queries directly or escalate them appropriately.
- **Records Management:** Securely view and update patient medical history and attachments.

---

## 🛠️ Tech Stack

- **Frontend:** React (v19), Vite, Tailwind CSS (v4), Zustand (State Management), React Router, Lucide Icons, Recharts.
- **Backend:** Python (v3.10+), FastAPI, Pydantic, Supabase Python Client.
- **Database & Authentication:** Supabase (PostgreSQL, GoTrue Auth, Storage).

---

## 🚀 Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

- [Node.js (v18+)](https://nodejs.org/)
- [Python (v3.10+)](https://www.python.org/)
- [Supabase Account](https://supabase.com/)

### 1. Supabase Setup

1. Create a new project in [Supabase](https://supabase.com/).
2. From your Supabase dashboard, go to the SQL Editor and execute the schema initialization scripts found in `SUPABASE_SETUP.sql`.
   - This sets up all necessary tables: `patient_profiles`, `appointments`, `patient_queries`, `patient_reports`, `notifications`, etc.
3. Obtain your `Project URL` and `anon public key` from **Settings -> API**.

### 2. Frontend Setup

1. Open your terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install the necessary NPM dependencies:
   ```bash
   npm install
   ```
3. Establish the environment configuration by creating a `.env.local` (or `.env`) file in the `frontend` directory:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
4. Start the frontend development server:
   ```bash
   npm run dev
   ```
5. The application will be running on `http://localhost:5173`.

### 3. Backend Setup

1. Open a new terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   # Windows
   python -m venv venv
   .\venv\Scripts\activate

   # macOS / Linux
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install backend dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set up the backend environment variables by creating a `.env` file in the `backend` directory:
   ```env
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_KEY=your_supabase_anon_key
   ```
5. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload
   ```
6. The backend API will be available at `http://localhost:8000`. You can test the API interactive documentation at `http://localhost:8000/docs`.

---

## 📂 Repository Structure

```text
├── backend/                  # FastAPI Python backend
│   ├── main.py               # Application entry point
│   ├── requirements.txt      # Python dependencies
│   └── ... 
├── frontend/                 # React frontend application
│   ├── index.html            # Vite entry HTML
│   ├── package.json          # Node dependencies
│   ├── src/                  # Source files (components, pages, lib)
│   └── ...
├── SUPABASE_SETUP.sql        # Database initialization schema
└── README.md                 # Project documentation (this file)
```

---

## 📄 License

This project is licensed under the [MIT License](./LICENSE).
