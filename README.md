# Dental Patient Query (Dental OPD App)

A comprehensive Dental OPD (Outpatient Department) Management Application designed to streamline patient queries, appointments, and dental records. The application consists of a modern React frontend and a robust Python FastAPI backend, integrated with Supabase for authentication and database management.

## Project Structure

This repository is structured as a monorepo containing both the frontend and backend applications:

- `/frontend`: React application built with Vite, Tailwind CSS, and Zustand. [Read more](./frontend/README.md)
- `/backend`: Python backend API built with FastAPI. [Read more](./backend/README.md)

## Tech Stack

- **Frontend**: React (v19), Vite, Tailwind CSS (v4), Zustand, React Router, Recharts
- **Backend**: Python, FastAPI, Pydantic, Supabase Python Client
- **Database / Auth**: Supabase (PostgreSQL)

## Getting Started

### Prerequisites

- Node.js (v18+)
- Python (v3.10+)
- Supabase account and project

### Setup

1. Clone the repository.
2. Follow the setup instructions in the respective directories:
   - [Frontend Setup](./frontend/README.md)
   - [Backend Setup](./backend/README.md)
3. Configure your Supabase database using the provided `supabase_schema.sql`.

## License

This project is licensed under the MIT License.
