<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectMilestone;
use App\Models\ProjectTemplate;
use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProjectTemplateController extends Controller
{
    public function index(): JsonResponse
    {
        $templates = ProjectTemplate::orderByDesc('is_system')->orderBy('name')->get();

        return response()->json(['success' => true, 'templates' => $templates]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateTemplate($request);
        $validated['is_system'] = false;

        $template = ProjectTemplate::create($validated);

        return response()->json(['success' => true, 'template' => $template], 201);
    }

    public function update(Request $request, ProjectTemplate $projectTemplate): JsonResponse
    {
        $validated = $this->validateTemplate($request);
        $projectTemplate->update($validated);

        return response()->json(['success' => true, 'template' => $projectTemplate]);
    }

    public function destroy(ProjectTemplate $projectTemplate): JsonResponse
    {
        if ($projectTemplate->is_system) {
            return response()->json([
                'success' => false,
                'message' => 'Built-in project templates cannot be deleted.',
            ], 422);
        }

        $projectTemplate->delete();

        return response()->json(['success' => true, 'message' => 'Template deleted.']);
    }

    public function instantiate(Request $request, ProjectTemplate $projectTemplate): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'client' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
            'start_date' => ['required', 'date'],
            'deadline' => ['nullable', 'date'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'status' => ['nullable', Rule::in(['Planning', 'In Progress', 'On Hold', 'Completed'])],
            'assigned_to' => ['nullable', 'string', 'max:120'],
            'milestone_indices' => ['nullable', 'array'],
            'milestone_indices.*' => ['integer', 'min:0'],
            'task_indices' => ['nullable', 'array'],
            'task_indices.*' => ['integer', 'min:0'],
        ]);

        $start = Carbon::parse($validated['start_date']);
        $deadline = ! empty($validated['deadline'])
            ? Carbon::parse($validated['deadline'])->toDateString()
            : $start->copy()->addDays($projectTemplate->estimated_days)->toDateString();

        $templateMilestones = $projectTemplate->milestones ?? [];
        $templateTasks = $projectTemplate->tasks ?? [];

        $selectedMilestones = isset($validated['milestone_indices'])
            ? array_values(array_intersect_key($templateMilestones, array_flip($validated['milestone_indices'])))
            : $templateMilestones;

        $selectedTasks = isset($validated['task_indices'])
            ? array_values(array_intersect_key($templateTasks, array_flip($validated['task_indices'])))
            : $templateTasks;

        $result = DB::transaction(function () use ($validated, $projectTemplate, $start, $deadline, $selectedMilestones, $selectedTasks) {
            $project = Project::create([
                'client_id' => $validated['client_id'] ?? null,
                'name' => trim($validated['name']),
                'client' => trim($validated['client']),
                'description' => $validated['description'] ?? $projectTemplate->description,
                'start_date' => $start->toDateString(),
                'deadline' => $deadline,
                'progress' => 0,
                'status' => $validated['status'] ?? 'Planning',
                'budget' => $validated['budget'] ?? $projectTemplate->default_budget,
            ]);

            $createdMilestones = [];
            foreach ($selectedMilestones as $index => $ms) {
                $offset = max(0, min(730, (int) ($ms['day_offset'] ?? 0)));
                $createdMilestones[] = ProjectMilestone::create([
                    'project_id' => $project->id,
                    'title' => (string) $ms['title'],
                    'description' => $ms['description'] ?? null,
                    'due_date' => $start->copy()->addDays($offset)->toDateString(),
                    'status' => 'Pending',
                    'sort_order' => $index,
                ]);
            }

            $createdTasks = [];
            foreach ($selectedTasks as $taskDef) {
                $offset = max(0, min(730, (int) ($taskDef['day_offset'] ?? 0)));
                $createdTasks[] = Task::create([
                    'project_id' => $project->id,
                    'client_id' => $project->client_id,
                    'title' => (string) $taskDef['title'],
                    'description' => $taskDef['description'] ?? null,
                    'client' => $project->client,
                    'assigned_to' => $validated['assigned_to'] ?? null,
                    'priority' => in_array($taskDef['priority'] ?? 'Medium', ['Low', 'Medium', 'High', 'Urgent'], true)
                        ? $taskDef['priority']
                        : 'Medium',
                    'status' => 'To Do',
                    'due_date' => $start->copy()->addDays($offset)->toDateString(),
                ]);
            }

            return [
                'project' => $project,
                'milestones' => $createdMilestones,
                'tasks' => $createdTasks,
            ];
        });

        return response()->json([
            'success' => true,
            'project' => $result['project'],
            'milestones' => $result['milestones'],
            'tasks' => $result['tasks'],
        ], 201);
    }

    private function validateTemplate(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:1000'],
            'default_budget' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['required', 'integer', 'min:1', 'max:730'],
            'milestones' => ['required', 'array', 'max:30'],
            'milestones.*.title' => ['required', 'string', 'max:180'],
            'milestones.*.day_offset' => ['required', 'integer', 'min:0', 'max:730'],
            'milestones.*.description' => ['nullable', 'string', 'max:500'],
            'tasks' => ['required', 'array', 'max:80'],
            'tasks.*.title' => ['required', 'string', 'max:200'],
            'tasks.*.description' => ['nullable', 'string', 'max:500'],
            'tasks.*.priority' => ['required', Rule::in(['Low', 'Medium', 'High', 'Urgent'])],
            'tasks.*.day_offset' => ['required', 'integer', 'min:0', 'max:730'],
            'tasks.*.milestone_title' => ['nullable', 'string', 'max:180'],
        ]);
    }
}
