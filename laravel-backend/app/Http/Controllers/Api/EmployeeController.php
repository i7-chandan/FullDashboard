<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmployeeController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'employees' => Employee::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:employees,email'],
            'phone' => ['nullable', 'string', 'max:40'],
            'role' => ['required', 'string', 'max:120'],
            'department' => ['required', 'string', 'max:100'],
            'employment_type' => ['required', Rule::in(['Full-time', 'Part-time', 'Freelancer', 'Contract'])],
            'payment_type' => ['required', Rule::in(['Hourly', 'Monthly'])],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'pay_rate' => ['required', 'numeric', 'min:0.01'],
            'start_date' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['Active', 'Inactive'])],
        ]);

        $validated['email'] = strtolower($validated['email']);
        $validated['employee_code'] = 'FHS-EMP-'.str_pad((string) (Employee::max('id') + 1), 3, '0', STR_PAD_LEFT);
        $employee = Employee::create($validated);

        return response()->json(['success' => true, 'employee' => $employee], 201);
    }

    public function update(Request $request, Employee $employee): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', Rule::unique('employees', 'email')->ignore($employee->id)],
            'phone' => ['nullable', 'string', 'max:40'],
            'role' => ['required', 'string', 'max:120'],
            'department' => ['required', 'string', 'max:100'],
            'employment_type' => ['required', Rule::in(['Full-time', 'Part-time', 'Freelancer', 'Contract'])],
            'payment_type' => ['required', Rule::in(['Hourly', 'Monthly'])],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'pay_rate' => ['required', 'numeric', 'min:0.01'],
            'start_date' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['Active', 'Inactive'])],
        ]);

        $validated['email'] = strtolower($validated['email']);
        $employee->update($validated);

        return response()->json(['success' => true, 'employee' => $employee]);
    }

    public function destroy(Employee $employee): JsonResponse
    {
        $employee->delete();

        return response()->json(['success' => true, 'message' => 'Employee deleted.']);
    }
}
