<?php

use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CalendarEventController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\CommunicationController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DocumentController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\GoalKpiController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\LeadController;
use App\Http\Controllers\Api\LeaveRequestController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PayrollController;
use App\Http\Controllers\Api\PerformanceReviewController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\ProjectTemplateController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SalarySlipController;
use App\Http\Controllers\Api\SettingController;
use App\Http\Controllers\Api\SupportTicketController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TimeEntryController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Public health & authentication endpoints
Route::get('/health', fn () => response()->json(['success' => true, 'service' => 'FHS Laravel API']));
Route::get('/auth/status', [AuthController::class, 'status']);
Route::post('/auth/setup-admin', [AuthController::class, 'setupAdmin']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/register', [AuthController::class, 'register']);

// Protected Sanctum API endpoints with module-level RBAC enforcement
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
    Route::put('/auth/password', [AuthController::class, 'changePassword']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard', [DashboardController::class, 'summary'])->middleware('module:Dashboard');
    Route::get('/reports', [ReportController::class, 'summary'])->middleware('module:Reports');

    Route::apiResource('users', UserController::class)->middleware('module:Users');
    Route::apiResource('roles', RoleController::class)->middleware('module:Roles & Permissions');

    Route::apiResource('clients', ClientController::class)->middleware('module:Clients');
    Route::apiResource('leads', LeadController::class)->middleware('module:Leads');
    Route::apiResource('projects', ProjectController::class)->middleware('module:Projects');
    Route::get('/projects/{project}/milestones', [ProjectController::class, 'milestones'])->middleware('module:Projects');
    Route::post('/projects/{project}/milestones', [ProjectController::class, 'storeMilestone'])->middleware('module:Projects');
    Route::put('/milestones/{milestone}', [ProjectController::class, 'updateMilestone'])->middleware('module:Projects');
    Route::delete('/milestones/{milestone}', [ProjectController::class, 'destroyMilestone'])->middleware('module:Projects');

    Route::post('/project-templates/{projectTemplate}/instantiate', [ProjectTemplateController::class, 'instantiate'])
        ->middleware('module:Projects');
    Route::apiResource('project-templates', ProjectTemplateController::class)
        ->parameters(['project-templates' => 'projectTemplate'])
        ->only(['index', 'store', 'update', 'destroy'])
        ->middleware('module:Projects');

    Route::apiResource('tasks', TaskController::class)->middleware('module:Tasks');

    Route::apiResource('employees', EmployeeController::class)->middleware('module:Employees');
    Route::apiResource('attendances', AttendanceController::class)->middleware('module:Attendance');
    Route::apiResource('leaves', LeaveRequestController::class)
        ->parameters(['leaves' => 'leaveRequest'])
        ->middleware('module:Attendance');
    Route::apiResource('performance-reviews', PerformanceReviewController::class)->middleware('module:Performance');

    Route::apiResource('time-entries', TimeEntryController::class)->middleware('module:Time Tracking');
    Route::apiResource('calendar-events', CalendarEventController::class)->middleware('module:Calendar');

    Route::apiResource('invoices', InvoiceController::class)->middleware('module:Invoices');
    Route::apiResource('payments', PaymentController::class)->middleware('module:Payments');
    Route::apiResource('expenses', ExpenseController::class)->middleware('module:Expenses');
    Route::apiResource('payrolls', PayrollController::class)->middleware('module:Payroll');
    Route::apiResource('salary-slips', SalarySlipController::class)
        ->only(['index', 'store', 'destroy'])
        ->middleware('module:Salary Slip Generator');

    Route::apiResource('documents', DocumentController::class)
        ->only(['index', 'store', 'destroy'])
        ->middleware('module:Documents');

    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead'])->middleware('module:Notifications');
    Route::delete('/notifications/clear', [NotificationController::class, 'clearAll'])->middleware('module:Notifications');
    Route::apiResource('notifications', NotificationController::class)->middleware('module:Notifications');

    Route::post('/support-tickets/{supportTicket}/replies', [SupportTicketController::class, 'addReply'])
        ->middleware('module:Support Tickets');
    Route::apiResource('support-tickets', SupportTicketController::class)->middleware('module:Support Tickets');

    Route::apiResource('communications', CommunicationController::class)->middleware('module:Communication');
    Route::apiResource('goals-kpis', GoalKpiController::class)
        ->parameters(['goals-kpis' => 'goalKpi'])
        ->middleware('module:Goals & KPI');

    Route::get('/settings', [SettingController::class, 'index']);
    Route::put('/settings', [SettingController::class, 'update'])->middleware('module:Settings');
    Route::post('/settings/reset', [SettingController::class, 'reset'])->middleware('module:Settings');
});
