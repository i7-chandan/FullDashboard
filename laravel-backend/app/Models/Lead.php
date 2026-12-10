<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Lead extends Model
{
    protected $fillable = [
        'owner_id',
        'name',
        'company',
        'email',
        'phone',
        'country',
        'source',
        'status',
        'value',
    ];

    protected $casts = [
        'value' => 'float',
    ];
}
