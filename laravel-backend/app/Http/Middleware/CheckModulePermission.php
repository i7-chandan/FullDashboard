<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckModulePermission
{
    private const READ_ALIAS_MODULES = [
        'Clients' => ['Client Portal', 'Projects', 'Tasks', 'Invoices', 'Payments', 'Time Tracking', 'Calendar', 'Documents', 'Support Tickets', 'Reports'],
        'Projects' => ['Client Portal', 'Tasks', 'Time Tracking', 'Project Kanban', 'Documents', 'Reports'],
        'Tasks' => ['Employee Portal', 'Client Portal', 'Project Kanban', 'Reports'],
        'Employees' => ['Employee Portal', 'Attendance', 'Performance', 'Payroll', 'Salary Slip Generator', 'Time Tracking', 'Calendar', 'Clients', 'Projects', 'Reports'],
        'Attendance' => ['Employee Portal', 'Performance', 'Reports'],
        'Invoices' => ['Client Portal', 'Payments', 'Revenue Analytics', 'Profit & Loss', 'Reports'],
        'Payments' => ['Client Portal', 'Revenue Analytics', 'Profit & Loss', 'Reports'],
        'Expenses' => ['Profit & Loss', 'Reports'],
        'Payroll' => ['Employee Portal', 'Profit & Loss', 'Salary Slip Generator', 'Reports'],
        'Documents' => ['Client Portal', 'Employee Portal'],
        'Roles & Permissions' => ['Users'],
    ];

    public function handle(Request $request, Closure $next, string $module): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Unauthenticated.'], 401);
        }

        if ($user->status !== 'Active') {
            return response()->json(['success' => false, 'message' => 'Account is inactive or suspended.'], 403);
        }

        if ($user->hasModuleAccess($module)) {
            return $next($request);
        }

        if ($request->isMethod('GET')) {
            foreach (self::READ_ALIAS_MODULES[$module] ?? [] as $alias) {
                if ($user->hasModuleAccess($alias)) {
                    return $next($request);
                }
            }
        }

        if ($module === 'Attendance' && $request->isMethod('POST') && $user->hasModuleAccess('Employee Portal')) {
            return $next($request);
        }

        if ($module === 'Tasks' && $request->isMethod('POST') && $user->hasModuleAccess('Project Kanban')) {
            return $next($request);
        }

        if ($module === 'Tasks' && $request->isMethod('PUT') && ($user->hasModuleAccess('Employee Portal') || $user->hasModuleAccess('Project Kanban'))) {
            return $next($request);
        }

        return response()->json([
            'success' => false,
            'message' => "Forbidden: role lacks access to {$module}.",
        ], 403);
    }
}
