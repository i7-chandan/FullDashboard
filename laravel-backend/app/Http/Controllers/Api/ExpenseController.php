<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ExpenseController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'expenses' => Expense::orderByDesc('date')->orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'date' => ['required', 'date'],
            'method' => ['required', 'string', 'max:60'],
            'notes' => ['nullable', 'string'],
        ]);

        $expense = Expense::create($validated);

        return response()->json(['success' => true, 'expense' => $expense], 201);
    }

    public function update(Request $request, Expense $expense): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'date' => ['required', 'date'],
            'method' => ['required', 'string', 'max:60'],
            'notes' => ['nullable', 'string'],
        ]);

        $expense->update($validated);

        return response()->json(['success' => true, 'expense' => $expense]);
    }

    public function destroy(Expense $expense): JsonResponse
    {
        $expense->delete();

        return response()->json(['success' => true, 'message' => 'Expense deleted.']);
    }
}
