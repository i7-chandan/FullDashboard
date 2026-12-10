<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PaymentController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'payments' => Payment::orderByDesc('date')->orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'transaction_id' => ['nullable', 'string', 'max:60', 'unique:payments,transaction_id'],
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'client' => ['required', 'string', 'max:160'],
            'invoice_number' => ['nullable', 'string', 'max:60'],
            'date' => ['required', 'date'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'method' => ['required', 'string', 'max:60'],
            'status' => ['required', Rule::in(['Pending', 'Completed', 'Failed', 'Refunded'])],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        if (empty($validated['transaction_id'])) {
            $next = (Payment::max('id') ?? 0) + 1001;
            $validated['transaction_id'] = 'TXN-' . $next;
        }

        $payment = Payment::create($validated);

        return response()->json(['success' => true, 'payment' => $payment], 201);
    }

    public function update(Request $request, Payment $payment): JsonResponse
    {
        $validated = $request->validate([
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'client' => ['required', 'string', 'max:160'],
            'invoice_number' => ['nullable', 'string', 'max:60'],
            'date' => ['required', 'date'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'method' => ['required', 'string', 'max:60'],
            'status' => ['required', Rule::in(['Pending', 'Completed', 'Failed', 'Refunded'])],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        $payment->update($validated);

        return response()->json(['success' => true, 'payment' => $payment]);
    }

    public function destroy(Payment $payment): JsonResponse
    {
        $payment->delete();

        return response()->json(['success' => true, 'message' => 'Payment deleted.']);
    }
}
