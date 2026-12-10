<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TimeEntry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TimeEntryController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'time_entries' => TimeEntry::orderByDesc('date')->orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee' => ['required', 'string', 'max:120'],
            'client' => ['nullable', 'string', 'max:160'],
            'project' => ['nullable', 'string', 'max:180'],
            'date' => ['required', 'date'],
            'start_time' => ['nullable', 'string', 'max:10'],
            'end_time' => ['nullable', 'string', 'max:10'],
            'hours' => ['required', 'numeric', 'min:0.01', 'max:24'],
            'billable' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['user_id'] = $request->user()?->id;
        $validated['billable'] = $validated['billable'] ?? true;
        $entry = TimeEntry::create($validated);

        return response()->json(['success' => true, 'time_entry' => $entry], 201);
    }

    public function update(Request $request, TimeEntry $timeEntry): JsonResponse
    {
        $validated = $request->validate([
            'employee' => ['required', 'string', 'max:120'],
            'client' => ['nullable', 'string', 'max:160'],
            'project' => ['nullable', 'string', 'max:180'],
            'date' => ['required', 'date'],
            'start_time' => ['nullable', 'string', 'max:10'],
            'end_time' => ['nullable', 'string', 'max:10'],
            'hours' => ['required', 'numeric', 'min:0.01', 'max:24'],
            'billable' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $timeEntry->update($validated);

        return response()->json(['success' => true, 'time_entry' => $timeEntry]);
    }

    public function destroy(TimeEntry $timeEntry): JsonResponse
    {
        $timeEntry->delete();

        return response()->json(['success' => true, 'message' => 'Time entry deleted.']);
    }
}
