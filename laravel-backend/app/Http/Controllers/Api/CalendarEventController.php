<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CalendarEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CalendarEventController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'events' => CalendarEvent::orderBy('date')->orderBy('time')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'type' => ['required', Rule::in(['Meeting', 'Appointment', 'Task Deadline', 'Employee Schedule', 'Other'])],
            'date' => ['required', 'date'],
            'time' => ['required', 'string', 'max:10'],
            'end_time' => ['required', 'string', 'max:10'],
            'client' => ['nullable', 'string', 'max:160'],
            'employee' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['created_by'] = $request->user()?->id;
        $event = CalendarEvent::create($validated);

        return response()->json(['success' => true, 'event' => $event], 201);
    }

    public function update(Request $request, CalendarEvent $calendarEvent): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'type' => ['required', Rule::in(['Meeting', 'Appointment', 'Task Deadline', 'Employee Schedule', 'Other'])],
            'date' => ['required', 'date'],
            'time' => ['required', 'string', 'max:10'],
            'end_time' => ['required', 'string', 'max:10'],
            'client' => ['nullable', 'string', 'max:160'],
            'employee' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string'],
        ]);

        $calendarEvent->update($validated);

        return response()->json(['success' => true, 'event' => $calendarEvent]);
    }

    public function destroy(CalendarEvent $calendarEvent): JsonResponse
    {
        $calendarEvent->delete();

        return response()->json(['success' => true, 'message' => 'Calendar event deleted.']);
    }
}
