<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CalendarEvent;
use App\Models\Client;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Task;
use App\Models\TimeEntry;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function summary(): JsonResponse
    {
        $today = now()->toDateString();
        $month = now()->format('Y-m');

        $clients = Client::orderByDesc('id')->get();
        $projects = Project::orderByDesc('id')->get();
        $tasks = Task::orderByDesc('id')->get();
        $payments = Payment::where('status', 'Completed')->get();
        $timeEntries = TimeEntry::all();
        $upcomingEvents = CalendarEvent::where('date', '>=', $today)
            ->orderBy('date')
            ->orderBy('time')
            ->limit(4)
            ->get();

        $monthlyPayments = $payments->filter(fn ($p) => str_starts_with((string) $p->date, $month));

        return response()->json([
            'success' => true,
            'summary' => [
                'totalClients' => $clients->count(),
                'activeProjects' => $projects->where('status', 'In Progress')->values(),
                'pendingTasksCount' => $tasks->where('status', '!=', 'Completed')->count(),
                'overdueTasksCount' => $tasks->filter(fn ($t) => $t->status !== 'Completed' && $t->due_date && $t->due_date < $today)->count(),
                'monthlyUSD' => $monthlyPayments->where('currency', 'USD')->sum('amount'),
                'monthlyINR' => $monthlyPayments->where('currency', 'INR')->sum('amount'),
                'totalHours' => $timeEntries->sum('hours'),
                'billableHours' => $timeEntries->where('billable', true)->sum('hours'),
                'upcomingEvents' => $upcomingEvents,
                'recentClients' => $clients->take(2)->values(),
                'recentProjects' => $projects->take(2)->values(),
                'recentTasks' => $tasks->take(2)->values(),
            ],
        ]);
    }
}
