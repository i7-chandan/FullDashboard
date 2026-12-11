<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectMilestone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'projects' => Project::withCount([
                'milestones',
                'milestones as milestones_completed_count' => fn ($q) => $q->where('status', 'Completed'),
            ])->orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'client_id' => ['nullable', 'exists:clients,id'],
            'name' => ['required', 'string', 'max:180'],
            'client' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'start_date' => ['nullable', 'date'],
            'deadline' => ['nullable', 'date'],
            'progress' => ['integer', 'min:0', 'max:100'],
            'status' => ['required', Rule::in(['Planning', 'In Progress', 'On Hold', 'Completed'])],
            'budget' => ['nullable', 'numeric', 'min:0'],
        ]);

        $project = Project::create($validated);

        return response()->json(['success' => true, 'project' => $project], 201);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        $validated = $request->validate([
            'client_id' => ['nullable', 'exists:clients,id'],
            'name' => ['required', 'string', 'max:180'],
            'client' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'start_date' => ['nullable', 'date'],
            'deadline' => ['nullable', 'date'],
            'progress' => ['integer', 'min:0', 'max:100'],
            'status' => ['required', Rule::in(['Planning', 'In Progress', 'On Hold', 'Completed'])],
            'budget' => ['nullable', 'numeric', 'min:0'],
        ]);

        $project->update($validated);

        return response()->json(['success' => true, 'project' => $project]);
    }

    public function destroy(Project $project): JsonResponse
    {
        $project->delete();

        return response()->json(['success' => true, 'message' => 'Project deleted.']);
    }

    public function milestones(Project $project): JsonResponse
    {
        return response()->json([
            'success' => true,
            'milestones' => $project->milestones()->get(),
        ]);
    }

    public function storeMilestone(Request $request, Project $project): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:500'],
            'due_date' => ['nullable', 'date'],
            'status' => ['nullable', Rule::in(['Pending', 'In Progress', 'Completed'])],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $milestone = $project->milestones()->create([
            'title' => trim($validated['title']),
            'description' => $validated['description'] ?? null,
            'due_date' => $validated['due_date'] ?? null,
            'status' => $validated['status'] ?? 'Pending',
            'sort_order' => $validated['sort_order'] ?? $project->milestones()->count(),
        ]);

        return response()->json(['success' => true, 'milestone' => $milestone], 201);
    }

    public function updateMilestone(Request $request, ProjectMilestone $milestone): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:500'],
            'due_date' => ['nullable', 'date'],
            'status' => ['sometimes', 'required', Rule::in(['Pending', 'In Progress', 'Completed'])],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ]);

        $milestone->update($validated);

        return response()->json(['success' => true, 'milestone' => $milestone]);
    }

    public function destroyMilestone(ProjectMilestone $milestone): JsonResponse
    {
        $milestone->delete();

        return response()->json(['success' => true, 'message' => 'Milestone deleted.']);
    }
}
