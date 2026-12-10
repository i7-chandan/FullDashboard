<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    protected $fillable = [
        'invoice_number', 'client_id', 'client', 'email', 'date', 'due_date',
        'currency', 'service', 'quantity', 'rate', 'tax', 'total', 'status', 'notes',
    ];
    protected $casts = ['quantity' => 'float', 'rate' => 'float', 'tax' => 'float', 'total' => 'float'];
}
