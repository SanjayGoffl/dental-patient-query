# Dental OPD - Backend

The API backend for the Dental OPD application, providing endpoints for patient query management, authentication, and data processing.

## Tech Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Database / Auth**: Supabase Python Client
- **Validation / Settings**: Pydantic, Pydantic Settings
- **HTTP Client**: HTTPX
- **Security**: python-jose[cryptography]

## Getting Started

### Prerequisites

- Python 3.10 or higher
- A Supabase project

### Installation

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment (recommended):
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Environment Variables

Create a `.env` file in the `backend` directory with the following variables:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_service_role_key
JWT_SECRET=your_jwt_secret
```

### Running the Server

Start the FastAPI development server:

```bash
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`. You can access the interactive API documentation at `http://localhost:8000/docs`.
