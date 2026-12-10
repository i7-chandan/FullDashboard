<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    protected $fillable = [
        'client_id',
        'name',
        'client',
        'description',
        'start_date',
        'deadline',
        'progress',
        'status',
        'budget',
    ];

    protected $casts = [
        'progress' => 'integer',
        'budget' => 'float',
    ];
}
