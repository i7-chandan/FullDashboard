<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PerformanceReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PerformanceReviewController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'reviews' => PerformanceReview::with('employee')->orderByDesc('review_date')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => ['required', 'integer', 'exists:employees,id'],
            'review_date' => ['required', 'date'],
            'period' => ['required', Rule::in(['Monthly', 'Quarterly', 'Annual'])],
            'productivity' => ['required', 'integer', 'min:0', 'max:100'],
            'quality' => ['required', 'integer', 'min:0', 'max:100'],
            'attendance' => ['required', 'integer', 'min:0', 'max:100'],
            'communication' => ['required', 'integer', 'min:0', 'max:100'],
            'goals' => ['nullable', 'string'],
            'feedback' => ['nullable', 'string'],
            'status' => ['required', Rule::in(['In Progress', 'Completed'])],
        ]);

        $review = PerformanceReview::create($validated)->load('employee');

        return response()->json(['success' => true, 'review' => $review], 201);
    }

    public function update(Request $request, PerformanceReview $performanceReview): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => ['required', 'integer', 'exists:employees,id'],
            'review_date' => ['required', 'date'],
            'period' => ['required', Rule::in(['Monthly', 'Quarterly', 'Annual'])],
            'productivity' => ['required', 'integer', 'min:0', 'max:100'],
            'quality' => ['required', 'integer', 'min:0', 'max:100'],
            'attendance' => ['required', 'integer', 'min:0', 'max:100'],
            'communication' => ['required', 'integer', 'min:0', 'max:100'],
            'goals' => ['nullable', 'string'],
            'feedback' => ['nullable', 'string'],
            'status' => ['required', Rule::in(['In Progress', 'Completed'])],
        ]);

        $performanceReview->update($validated);

        return response()->json(['success' => true, 'review' => $performanceReview->load('employee')]);
    }

    public function destroy(PerformanceReview $performanceReview): JsonResponse
    {
        $performanceReview->delete();

        return response()->json(['success' => true, 'message' => 'Performance review deleted.']);
    }
}
