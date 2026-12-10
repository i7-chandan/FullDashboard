<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Communication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CommunicationController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'messages' => Communication::orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'to_email' => ['required', 'string', 'max:160'],
            'subject' => ['required', 'string', 'max:200'],
            'message' => ['required', 'string'],
            'folder' => ['nullable', Rule::in(['Inbox', 'Sent', 'Drafts'])],
        ]);

        $validated['user_id'] = $request->user()?->id;
        $validated['folder'] = $validated['folder'] ?? 'Sent';
        $validated['read'] = $validated['folder'] === 'Sent';

        $comm = Communication::create($validated);

        return response()->json(['success' => true, 'message_item' => $comm], 201);
    }

    public function update(Request $request, Communication $communication): JsonResponse
    {
        $validated = $request->validate([
            'read' => ['sometimes', 'boolean'],
            'folder' => ['sometimes', Rule::in(['Inbox', 'Sent', 'Drafts'])],
        ]);

        $communication->update($validated);

        return response()->json(['success' => true, 'message_item' => $communication]);
    }

    public function destroy(Communication $communication): JsonResponse
    {
        $communication->delete();

        return response()->json(['success' => true, 'message' => 'Message deleted.']);
    }
}
