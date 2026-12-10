<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LeadController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'leads' => Lead::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'company' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'country' => ['nullable', 'string', 'max:80'],
            'source' => ['required', 'string', 'max:80'],
            'status' => ['required', Rule::in(['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'])],
            'value' => ['nullable', 'numeric', 'min:0'],
        ]);

        $lead = Lead::create($validated);

        return response()->json(['success' => true, 'lead' => $lead], 201);
    }

    public function update(Request $request, Lead $lead): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'company' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'country' => ['nullable', 'string', 'max:80'],
            'source' => ['required', 'string', 'max:80'],
            'status' => ['required', Rule::in(['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'])],
            'value' => ['nullable', 'numeric', 'min:0'],
        ]);

        $lead->update($validated);

        return response()->json(['success' => true, 'lead' => $lead]);
    }

    public function destroy(Lead $lead): JsonResponse
    {
        $lead->delete();

        return response()->json(['success' => true, 'message' => 'Lead deleted.']);
    }
}
