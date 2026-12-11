<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProjectTemplate extends Model
{
    protected $fillable = [
        'name',
        'category',
        'description',
        'default_budget',
        'estimated_days',
        'milestones',
        'tasks',
        'is_system',
    ];

    protected $casts = [
        'default_budget' => 'float',
        'estimated_days' => 'integer',
        'milestones' => 'array',
        'tasks' => 'array',
        'is_system' => 'boolean',
    ];
}
