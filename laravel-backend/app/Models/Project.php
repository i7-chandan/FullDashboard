<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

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

    public function milestones(): HasMany
    {
        return $this->hasMany(ProjectMilestone::class)->orderBy('sort_order')->orderBy('id');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
}
