<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\TicketReply;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SupportTicketController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'tickets' => SupportTicket::with('replies')->orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'client' => ['nullable', 'string', 'max:160'],
            'subject' => ['required', 'string', 'max:200'],
            'category' => ['required', 'string', 'max:80'],
            'priority' => ['required', Rule::in(['Low', 'Medium', 'High', 'Urgent'])],
            'status' => ['nullable', Rule::in(['Open', 'In Progress', 'Resolved', 'Closed'])],
            'description' => ['required', 'string'],
        ]);

        $validated['status'] = $validated['status'] ?? 'Open';
        $ticket = SupportTicket::create($validated)->load('replies');

        return response()->json(['success' => true, 'ticket' => $ticket], 201);
    }

    public function update(Request $request, SupportTicket $supportTicket): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', Rule::in(['Open', 'In Progress', 'Resolved', 'Closed'])],
            'priority' => ['sometimes', Rule::in(['Low', 'Medium', 'High', 'Urgent'])],
            'subject' => ['sometimes', 'string', 'max:200'],
            'description' => ['sometimes', 'string'],
        ]);

        $supportTicket->update($validated);

        return response()->json(['success' => true, 'ticket' => $supportTicket->load('replies')]);
    }

    public function addReply(Request $request, SupportTicket $supportTicket): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string'],
        ]);

        $reply = TicketReply::create([
            'ticket_id' => $supportTicket->id,
            'user_id' => $request->user()?->id,
            'author' => $request->user()?->name ?? 'Administrator',
            'message' => $validated['message'],
        ]);

        return response()->json([
            'success' => true,
            'reply' => $reply,
            'ticket' => $supportTicket->load('replies'),
        ], 201);
    }

    public function destroy(SupportTicket $supportTicket): JsonResponse
    {
        $supportTicket->delete();

        return response()->json(['success' => true, 'message' => 'Ticket deleted.']);
    }
}
