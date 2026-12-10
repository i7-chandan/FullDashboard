<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GoalKpi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class GoalKpiController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'goals' => GoalKpi::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'owner' => ['nullable', 'string', 'max:120'],
            'period' => ['required', Rule::in(['Monthly', 'Quarterly', 'Yearly'])],
            'target' => ['required', 'numeric', 'min:0.01'],
            'achieved' => ['nullable', 'numeric', 'min:0'],
            'unit' => ['required', 'string', 'max:40'],
            'status' => ['required', Rule::in(['Not Started', 'In Progress', 'Completed'])],
            'due_date' => ['nullable', 'date'],
        ]);

        $validated['achieved'] = $validated['achieved'] ?? 0;
        $goal = GoalKpi::create($validated);

        return response()->json(['success' => true, 'goal' => $goal], 201);
    }

    public function update(Request $request, GoalKpi $goalKpi): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'owner' => ['nullable', 'string', 'max:120'],
            'period' => ['required', Rule::in(['Monthly', 'Quarterly', 'Yearly'])],
            'target' => ['required', 'numeric', 'min:0.01'],
            'achieved' => ['nullable', 'numeric', 'min:0'],
            'unit' => ['required', 'string', 'max:40'],
            'status' => ['required', Rule::in(['Not Started', 'In Progress', 'Completed'])],
            'due_date' => ['nullable', 'date'],
        ]);

        $goalKpi->update($validated);

        return response()->json(['success' => true, 'goal' => $goalKpi]);
    }

    public function destroy(GoalKpi $goalKpi): JsonResponse
    {
        $goalKpi->delete();

        return response()->json(['success' => true, 'message' => 'Goal deleted.']);
    }
}
