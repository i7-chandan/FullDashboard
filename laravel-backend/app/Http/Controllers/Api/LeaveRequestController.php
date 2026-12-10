<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LeaveRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LeaveRequestController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'leaves' => LeaveRequest::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => ['required', 'exists:employees,id'],
            'leave_type' => ['required', 'string', 'max:80'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'reason' => ['nullable', 'string'],
        ]);

        $leave = LeaveRequest::create([...$validated, 'status' => 'Pending']);

        return response()->json(['success' => true, 'leave' => $leave], 201);
    }

    public function update(Request $request, LeaveRequest $leaveRequest): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => ['sometimes', 'required', 'exists:employees,id'],
            'leave_type' => ['sometimes', 'required', 'string', 'max:80'],
            'start_date' => ['sometimes', 'required', 'date'],
            'end_date' => ['sometimes', 'required', 'date'],
            'reason' => ['nullable', 'string'],
            'status' => ['sometimes', Rule::in(['Pending', 'Approved', 'Rejected'])],
        ]);

        if (isset($validated['status'])) {
            $validated['reviewed_by'] = $request->user()->id;
        }

        $leaveRequest->update($validated);

        return response()->json(['success' => true, 'leave' => $leaveRequest]);
    }

    public function destroy(LeaveRequest $leaveRequest): JsonResponse
    {
        $leaveRequest->delete();

        return response()->json(['success' => true, 'message' => 'Leave request deleted.']);
    }
}
