# VirtualEases Laravel 11 Backend

This directory contains the complete Laravel 11 REST API backend with Sanctum token authentication, role-based module access control (`CheckModulePermission`), database migrations covering all 24 VirtualEases ERP tables, Eloquent models, and controllers.

## Setup Instructions

```bash
cd laravel-backend
composer install
cp .env.example .env
php artisan key:generate
```

Configure your database in `.env` (PostgreSQL, MySQL, or SQLite):

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=virtualeases
DB_USERNAME=root
DB_PASSWORD=
```

Run migrations and seed default roles & starter records:

```bash
php artisan migrate --seed
php artisan serve --port=8000
```

## Connect the React Frontend to Laravel

In the root project `.env` (or `.env.local`), point the frontend API client to your Laravel server:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

On first launch, open the application in your browser. Since no hardcoded admin password is shipped in the codebase, the app automatically presents the **Initial Super Admin Setup** screen (`POST /api/auth/setup-admin`) so you can create your first Super Admin account securely.
