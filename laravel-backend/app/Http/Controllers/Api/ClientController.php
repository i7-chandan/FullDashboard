<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClientController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'clients' => Client::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'company' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:160', 'unique:clients,email'],
            'phone' => ['nullable', 'string', 'max:40'],
            'country' => ['required', 'string', 'max:80'],
            'service' => ['required', 'string', 'max:120'],
            'assistant' => ['nullable', 'string', 'max:120'],
            'currency' => ['required', Rule::in(['USD', 'INR', 'GBP', 'EUR'])],
            'status' => ['required', Rule::in(['Active', 'Inactive'])],
        ]);

        $validated['email'] = strtolower($validated['email']);
        $validated['assistant'] = $validated['assistant'] ?: 'Unassigned';
        $client = Client::create($validated);

        return response()->json(['success' => true, 'client' => $client], 201);
    }

    public function update(Request $request, Client $client): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'company' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:160', Rule::unique('clients', 'email')->ignore($client->id)],
            'phone' => ['nullable', 'string', 'max:40'],
            'country' => ['required', 'string', 'max:80'],
            'service' => ['required', 'string', 'max:120'],
            'assistant' => ['nullable', 'string', 'max:120'],
            'currency' => ['required', Rule::in(['USD', 'INR', 'GBP', 'EUR'])],
            'status' => ['required', Rule::in(['Active', 'Inactive'])],
        ]);

        $validated['email'] = strtolower($validated['email']);
        $validated['assistant'] = $validated['assistant'] ?: 'Unassigned';
        $client->update($validated);

        return response()->json(['success' => true, 'client' => $client]);
    }

    public function destroy(Client $client): JsonResponse
    {
        $client->delete();

        return response()->json(['success' => true, 'message' => 'Client deleted.']);
    }
}
