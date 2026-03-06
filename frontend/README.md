# Dental OPD - Frontend

The frontend for the Dental OPD application, built with modern web technologies to provide a fast, responsive, and intuitive user interface for managing dental patient queries.

## Tech Stack

- **Framework**: React (v19) via Vite
- **Styling**: Tailwind CSS (v4)
- **State Management**: Zustand
- **Routing**: React Router DOM
- **Charts/Analytics**: Recharts
- **Icons**: Lucide React
- **Backend Integration**: Supabase JS Client

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

### Environment Variables

Create a `.env` or `.env.local` file in the root of the frontend directory and add your Supabase and API credentials:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_URL=http://localhost:8000
```

### Development Server

Run the local development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173`.

### Build for Production

```bash
npm run build
npm run preview
```
