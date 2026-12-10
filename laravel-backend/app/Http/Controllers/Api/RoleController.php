<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        $roles = Role::withCount('users')->orderBy('id')->get();

        return response()->json(['success' => true, 'roles' => $roles]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:roles,name'],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', 'max:80'],
        ]);

        $role = Role::create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']),
            'description' => $validated['description'] ?? '',
            'permissions' => $validated['permissions'],
            'is_system' => false,
        ]);

        return response()->json(['success' => true, 'role' => $role->loadCount('users')], 201);
    }

    public function update(Request $request, Role $role): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('roles', 'name')->ignore($role->id)],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', 'max:80'],
        ]);

        if ($role->slug === 'super-admin') {
            return response()->json(['success' => false, 'message' => 'Super Admin permissions cannot be restricted.'], 422);
        }

        $role->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? '',
            'permissions' => $validated['permissions'],
        ]);

        return response()->json(['success' => true, 'role' => $role->loadCount('users')]);
    }

    public function destroy(Role $role): JsonResponse
    {
        if ($role->is_system || $role->slug === 'super-admin') {
            return response()->json(['success' => false, 'message' => 'System roles cannot be deleted.'], 422);
        }

        if ($role->users()->exists()) {
            return response()->json(['success' => false, 'message' => 'Reassign users before deleting this role.'], 422);
        }

        $role->delete();

        return response()->json(['success' => true, 'message' => 'Role deleted.']);
    }
}
