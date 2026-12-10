<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class NotificationController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'notifications' => Notification::orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'message' => ['required', 'string'],
            'type' => ['required', Rule::in(['Task', 'Project', 'Payment', 'Employee', 'Client', 'System'])],
        ]);

        $validated['user_id'] = $request->user()?->id;
        $validated['read'] = false;
        $notification = Notification::create($validated);

        return response()->json(['success' => true, 'notification' => $notification], 201);
    }

    public function update(Request $request, Notification $notification): JsonResponse
    {
        $validated = $request->validate([
            'read' => ['required', 'boolean'],
        ]);

        $notification->update($validated);

        return response()->json(['success' => true, 'notification' => $notification]);
    }

    public function markAllRead(): JsonResponse
    {
        Notification::where('read', false)->update(['read' => true]);

        return response()->json(['success' => true, 'message' => 'All notifications marked as read.']);
    }

    public function clearAll(): JsonResponse
    {
        Notification::query()->delete();

        return response()->json(['success' => true, 'message' => 'All notifications cleared.']);
    }

    public function destroy(Notification $notification): JsonResponse
    {
        $notification->delete();

        return response()->json(['success' => true, 'message' => 'Notification deleted.']);
    }
}
