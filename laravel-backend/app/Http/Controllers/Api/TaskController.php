<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'tasks' => Task::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'project_id' => ['nullable', 'exists:projects,id'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'client' => ['nullable', 'string', 'max:160'],
            'assigned_to' => ['nullable', 'string', 'max:120'],
            'priority' => ['required', Rule::in(['Low', 'Medium', 'High', 'Urgent'])],
            'status' => ['required', Rule::in(['To Do', 'In Progress', 'Review', 'Completed'])],
            'due_date' => ['nullable', 'date'],
        ]);

        $task = Task::create($validated);

        return response()->json(['success' => true, 'task' => $task], 201);
    }

    public function update(Request $request, Task $task): JsonResponse
    {
        $validated = $request->validate([
            'project_id' => ['nullable', 'exists:projects,id'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'client' => ['nullable', 'string', 'max:160'],
            'assigned_to' => ['nullable', 'string', 'max:120'],
            'priority' => ['sometimes', 'required', Rule::in(['Low', 'Medium', 'High', 'Urgent'])],
            'status' => ['sometimes', 'required', Rule::in(['To Do', 'In Progress', 'Review', 'Completed'])],
            'due_date' => ['nullable', 'date'],
        ]);

        $task->update($validated);

        return response()->json(['success' => true, 'task' => $task]);
    }

    public function destroy(Task $task): JsonResponse
    {
        $task->delete();

        return response()->json(['success' => true, 'message' => 'Task deleted.']);
    }
}
