<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Document;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DocumentController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'documents' => Document::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'employee_id' => ['nullable', 'integer', 'exists:employees,id'],
            'name' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'client' => ['nullable', 'string', 'max:160'],
            'project' => ['nullable', 'string', 'max:180'],
            'file_name' => ['required', 'string', 'max:255'],
            'file_type' => ['required', 'string', 'max:40'],
            'file_size' => ['required', 'string', 'max:40'],
            'size_bytes' => ['nullable', 'integer', 'min:0', 'max:3145728'],
            'upload_date' => ['required', 'date'],
            'data_url' => ['nullable', 'string'],
        ]);

        if (! empty($validated['data_url']) && ! preg_match('/^data:(application\/pdf|image\/(png|jpeg|jpg|webp|gif)|text\/plain|application\/vnd\.openxmlformats)/i', $validated['data_url'])) {
            return response()->json(['success' => false, 'message' => 'Unsupported file encoding.'], 422);
        }

        $doc = Document::create($validated);

        return response()->json(['success' => true, 'document' => $doc], 201);
    }

    public function destroy(Document $document): JsonResponse
    {
        $document->delete();

        return response()->json(['success' => true, 'message' => 'Document deleted.']);
    }
}
