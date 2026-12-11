<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function status(): JsonResponse
    {
        $hasAdmin = User::whereHas('role', fn ($q) => $q->where('slug', 'super-admin'))->exists();
        $requiresPasscode = ! $hasAdmin && trim((string) config('fhs.admin_passcode', '')) !== '';

        return response()->json([
            'success' => true,
            'needs_setup' => ! $hasAdmin,
            'requires_passcode' => $requiresPasscode,
        ]);
    }

    public function setupAdmin(Request $request): JsonResponse
    {
        $hasAdmin = User::whereHas('role', fn ($q) => $q->where('slug', 'super-admin'))->exists();
        if ($hasAdmin) {
            return response()->json(['success' => false, 'message' => 'Initial administrator already exists.'], 409);
        }

        $configuredPasscode = trim((string) config('fhs.admin_passcode', ''));
        if ($configuredPasscode !== '') {
            $provided = trim((string) $request->input('admin_passcode', ''));
            if ($provided === '' || ! hash_equals($configuredPasscode, $provided)) {
                return response()->json(['success' => false, 'message' => 'Invalid admin setup passcode.'], 403);
            }
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()],
        ]);

        $superAdminRole = Role::firstOrCreate(
            ['slug' => 'super-admin'],
            [
                'name' => 'Super Admin',
                'description' => 'Complete access to all business operations',
                'permissions' => ['Dashboard', 'Clients', 'Leads', 'Projects', 'Tasks', 'Employees', 'Attendance', 'Performance', 'Employee Portal', 'Client Portal', 'Time Tracking', 'Calendar', 'Invoices', 'Payments', 'Revenue Analytics', 'Expenses', 'Profit & Loss', 'Payroll', 'Documents', 'Reports', 'Roles & Permissions', 'Users', 'Notifications', 'Support Tickets', 'Communication', 'Project Kanban', 'Goals & KPI', 'Salary Slip Generator', 'Settings'],
                'is_system' => true,
            ]
        );

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower($validated['email']),
            'password' => $validated['password'],
            'role_id' => $superAdminRole->id,
            'job_title' => 'Super Administrator',
            'status' => 'Active',
            'last_login_at' => now(),
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => $user->load('role'),
        ], 201);
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()],
            'phone' => ['nullable', 'string', 'max:40'],
        ]);

        $defaultRole = Role::firstOrCreate(
            ['slug' => 'employee'],
            [
                'name' => 'Employee',
                'description' => 'Virtual assistant and delivery staff workspace',
                'permissions' => ['Dashboard', 'Employee Portal', 'Tasks', 'Project Kanban', 'Time Tracking', 'Calendar', 'Documents', 'Notifications', 'Communication'],
                'is_system' => true,
            ]
        );

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower($validated['email']),
            'password' => $validated['password'],
            'role_id' => $defaultRole->id,
            'phone' => $validated['phone'] ?? null,
            'job_title' => 'Team Member',
            'status' => 'Active',
            'last_login_at' => now(),
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => $user->load('role'),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::with('role')->where('email', strtolower($validated['email']))->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json(['success' => false, 'message' => 'Invalid email or password.'], 401);
        }

        if ($user->status !== 'Active') {
            return response()->json(['success' => false, 'message' => 'Account is inactive or suspended.'], 403);
        }

        $user->update(['last_login_at' => now()]);
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'user' => $request->user()->load('role'),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'job_title' => ['nullable', 'string', 'max:120'],
            'department' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:40'],
        ]);

        $user->update($validated);

        return response()->json(['success' => true, 'user' => $user->load('role')]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()],
        ]);

        $user = $request->user();
        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json(['success' => false, 'message' => 'Current password is incorrect.'], 422);
        }

        $user->update(['password' => $validated['password']]);
        $user->tokens()->where('id', '!=', $user->currentAccessToken()?->id)->delete();

        return response()->json(['success' => true, 'message' => 'Password updated successfully.']);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['success' => true, 'message' => 'Logged out.']);
    }
}
