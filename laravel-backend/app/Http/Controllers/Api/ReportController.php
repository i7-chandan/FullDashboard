<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Client;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Payroll;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\JsonResponse;

class ReportController extends Controller
{
    public function summary(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'summary' => [
                'clients' => [
                    'total' => Client::count(),
                    'active' => Client::where('status', 'Active')->count(),
                    'inactive' => Client::where('status', 'Inactive')->count(),
                ],
                'employees' => [
                    'total' => Employee::count(),
                    'active' => Employee::where('status', 'Active')->count(),
                    'attendance_records' => Attendance::count(),
                ],
                'projects' => [
                    'total' => Project::count(),
                    'active' => Project::where('status', 'In Progress')->count(),
                    'completed' => Project::where('status', 'Completed')->count(),
                    'tasks_total' => Task::count(),
                    'tasks_completed' => Task::where('status', 'Completed')->count(),
                ],
                'finance' => [
                    'invoiced_total' => round((float) Invoice::sum('total'), 2),
                    'payments_completed' => round((float) Payment::where('status', 'Completed')->sum('amount'), 2),
                    'expenses_total' => round((float) Expense::sum('amount'), 2),
                    'payroll_total' => round((float) Payroll::sum('net_salary'), 2),
                ],
            ],
        ]);
    }
}
