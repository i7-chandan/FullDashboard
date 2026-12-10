<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Expense extends Model
{
    protected $fillable = ['title', 'category', 'amount', 'currency', 'date', 'method', 'notes'];
    protected $casts = ['amount' => 'float'];
}
