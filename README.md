# Royalbrook Kindergarten School Management System

A production-grade Kindergarten School Management System MVP with strong security, auditability, offline support, and long-term reusability.

## Tech Stack

- **Frontend**: Next.js 16 (TypeScript), Tailwind CSS, PWA
- **Backend**: Supabase (PostgreSQL, Auth, RLS, Edge Functions)
- **Offline Support**: IndexedDB via Dexie.js (to be implemented)
- **Hosting**: Vercel (Frontend), Supabase (Backend)

## Features

- ✅ **Authentication**: Supabase Auth with role-based access control
- ✅ **Role-Based Access**: Admin and Receptionist dashboards
- ✅ **PWA Ready**: Manifest configured, service worker ready
- ✅ **Security**: Server-side role enforcement, protected routes
- 🚧 **Admissions**: Student registration (to be implemented)
- 🚧 **Payments**: Fee management and payment processing (to be implemented)
- 🚧 **Offline Support**: Local storage and sync (to be implemented)

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account and project

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Royalbrook
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

   Fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

4. **Set up Supabase Database**
   
   You'll need to create the database schema and RLS policies. SQL migrations will be provided in the `supabase/migrations` directory (to be created).

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## User Roles

### Admin
- Full system access
- Can manage grades, capacity, fees
- Can toggle edit permissions
- Can view all records

### Receptionist
- Can INSERT admissions and payments
- CANNOT update or delete historical payments
- Limited to admission and payment operations

## Project Structure

```
Royalbrook/
├── app/                    # Next.js app directory
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Dashboard pages (admin, receptionist)
│   └── layout.tsx         # Root layout
├── components/            # React components
│   └── dashboard/         # Dashboard components
├── lib/                   # Utility libraries
│   ├── auth/             # Authentication utilities
│   └── supabase/         # Supabase client configuration
├── public/                # Static assets
│   └── manifest.json     # PWA manifest
└── supabase/             # Supabase migrations (to be created)
```

## Security Features

- **No Trust in Frontend**: All sensitive logic enforced server-side via RLS
- **Role-Based Access Control**: Strict role separation
- **Append-Only Financial Records**: Payments are INSERT-ONLY
- **Audit Logging**: All changes are logged (to be implemented)
- **Soft Delete Policy**: Records are soft-deleted, not hard-deleted

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Next Steps

1. **Database Schema**: Create Supabase migrations for tables
2. **RLS Policies**: Implement Row Level Security policies
3. **Admissions Module**: Build student admission forms
4. **Payments Module**: Implement payment processing
5. **Offline Support**: Add IndexedDB and sync logic
6. **Audit Logging**: Implement audit trail system

## License

ISC

