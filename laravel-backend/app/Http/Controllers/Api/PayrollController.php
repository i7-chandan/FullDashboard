<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payroll;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PayrollController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'payrolls' => Payroll::orderByDesc('month')->orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => ['nullable', 'integer', 'exists:employees,id'],
            'employee_name' => ['required', 'string', 'max:120'],
            'month' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'salary_type' => ['required', 'string', 'max:40'],
            'basic_salary' => ['required', 'numeric', 'min:0'],
            'bonus' => ['nullable', 'numeric', 'min:0'],
            'deductions' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'payment_date' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['Pending', 'Paid', 'Processing'])],
            'notes' => ['nullable', 'string'],
        ]);

        $bonus = (float) ($validated['bonus'] ?? 0);
        $deductions = (float) ($validated['deductions'] ?? 0);
        $validated['bonus'] = $bonus;
        $validated['deductions'] = $deductions;
        $validated['net_salary'] = round((float) $validated['basic_salary'] + $bonus - $deductions, 2);

        $payroll = Payroll::create($validated);

        return response()->json(['success' => true, 'payroll' => $payroll], 201);
    }

    public function update(Request $request, Payroll $payroll): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => ['nullable', 'integer', 'exists:employees,id'],
            'employee_name' => ['required', 'string', 'max:120'],
            'month' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'salary_type' => ['required', 'string', 'max:40'],
            'basic_salary' => ['required', 'numeric', 'min:0'],
            'bonus' => ['nullable', 'numeric', 'min:0'],
            'deductions' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'payment_date' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['Pending', 'Paid', 'Processing'])],
            'notes' => ['nullable', 'string'],
        ]);

        $bonus = (float) ($validated['bonus'] ?? 0);
        $deductions = (float) ($validated['deductions'] ?? 0);
        $validated['bonus'] = $bonus;
        $validated['deductions'] = $deductions;
        $validated['net_salary'] = round((float) $validated['basic_salary'] + $bonus - $deductions, 2);

        $payroll->update($validated);

        return response()->json(['success' => true, 'payroll' => $payroll]);
    }

    public function destroy(Payroll $payroll): JsonResponse
    {
        $payroll->delete();

        return response()->json(['success' => true, 'message' => 'Payroll record deleted.']);
    }
}
