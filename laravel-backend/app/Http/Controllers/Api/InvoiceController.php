<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['success' => true, 'invoices' => Invoice::orderByDesc('id')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'invoice_number' => ['nullable', 'string', 'max:60', 'unique:invoices,invoice_number'],
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'client' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'date' => ['required', 'date'],
            'due_date' => ['required', 'date'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'service' => ['required', 'string', 'max:200'],
            'quantity' => ['required', 'numeric', 'min:0.01'],
            'rate' => ['required', 'numeric', 'min:0'],
            'tax' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'status' => ['required', Rule::in(['Draft', 'Pending', 'Paid', 'Overdue'])],
            'notes' => ['nullable', 'string'],
        ]);

        $tax = $validated['tax'] ?? 0;
        $subtotal = (float) $validated['quantity'] * (float) $validated['rate'];
        $total = round($subtotal + ($subtotal * (float) $tax / 100), 2);

        if (empty($validated['invoice_number'])) {
            $next = (Invoice::max('id') ?? 0) + 1001;
            $validated['invoice_number'] = 'INV-' . $next;
        }

        $validated['tax'] = $tax;
        $validated['total'] = $total;
        $invoice = Invoice::create($validated);

        return response()->json(['success' => true, 'invoice' => $invoice], 201);
    }

    public function update(Request $request, Invoice $invoice): JsonResponse
    {
        $validated = $request->validate([
            'invoice_number' => ['required', 'string', 'max:60', Rule::unique('invoices', 'invoice_number')->ignore($invoice->id)],
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'client' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'date' => ['required', 'date'],
            'due_date' => ['required', 'date'],
            'currency' => ['required', Rule::in(['USD', 'INR'])],
            'service' => ['required', 'string', 'max:200'],
            'quantity' => ['required', 'numeric', 'min:0.01'],
            'rate' => ['required', 'numeric', 'min:0'],
            'tax' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'status' => ['required', Rule::in(['Draft', 'Pending', 'Paid', 'Overdue'])],
            'notes' => ['nullable', 'string'],
        ]);

        $tax = $validated['tax'] ?? 0;
        $subtotal = (float) $validated['quantity'] * (float) $validated['rate'];
        $validated['tax'] = $tax;
        $validated['total'] = round($subtotal + ($subtotal * (float) $tax / 100), 2);

        $invoice->update($validated);

        return response()->json(['success' => true, 'invoice' => $invoice]);
    }

    public function destroy(Invoice $invoice): JsonResponse
    {
        $invoice->delete();

        return response()->json(['success' => true, 'message' => 'Invoice deleted.']);
    }
}
