<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = [
        'transaction_id', 'client_id', 'client', 'invoice_number', 'date',
        'amount', 'currency', 'method', 'status', 'reference', 'notes',
    ];
    protected $casts = ['amount' => 'float'];
}
