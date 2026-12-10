<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalarySlip;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SalarySlipController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'salary_slips' => SalarySlip::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => ['nullable', 'integer', 'exists:employees,id'],
            'employee_code' => ['nullable', 'string', 'max:60'],
            'employee_name' => ['required', 'string', 'max:120'],
            'designation' => ['nullable', 'string', 'max:120'],
            'department' => ['nullable', 'string', 'max:100'],
            'month' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'working_days' => ['required', 'integer', 'min:1', 'max:31'],
            'paid_days' => ['required', 'integer', 'min:0', 'max:31'],
            'basic_salary' => ['required', 'numeric', 'min:0'],
            'hra' => ['nullable', 'numeric', 'min:0'],
            'allowances' => ['nullable', 'numeric', 'min:0'],
            'bonus' => ['nullable', 'numeric', 'min:0'],
            'deductions' => ['nullable', 'numeric', 'min:0'],
            'tax' => ['nullable', 'numeric', 'min:0'],
            'payment_date' => ['nullable', 'date'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'notes' => ['nullable', 'string'],
        ]);

        $basic = (float) $validated['basic_salary'];
        $hra = (float) ($validated['hra'] ?? 0);
        $allowances = (float) ($validated['allowances'] ?? 0);
        $bonus = (float) ($validated['bonus'] ?? 0);
        $deductions = (float) ($validated['deductions'] ?? 0);
        $tax = (float) ($validated['tax'] ?? 0);

        $gross = round($basic + $hra + $allowances + $bonus, 2);
        $totalDed = round($deductions + $tax, 2);
        $net = round($gross - $totalDed, 2);

        $validated['hra'] = $hra;
        $validated['allowances'] = $allowances;
        $validated['bonus'] = $bonus;
        $validated['deductions'] = $deductions;
        $validated['tax'] = $tax;
        $validated['gross_salary'] = $gross;
        $validated['total_deductions'] = $totalDed;
        $validated['net_salary'] = $net;

        $slip = SalarySlip::create($validated);

        return response()->json(['success' => true, 'salary_slip' => $slip], 201);
    }

    public function destroy(SalarySlip $salarySlip): JsonResponse
    {
        $salarySlip->delete();

        return response()->json(['success' => true, 'message' => 'Salary slip deleted.']);
    }
}
