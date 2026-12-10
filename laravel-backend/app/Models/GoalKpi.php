<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GoalKpi extends Model
{
    protected $table = 'goals_kpis';
    protected $fillable = ['title', 'category', 'owner', 'period', 'target', 'achieved', 'unit', 'status', 'due_date'];
    protected $casts = ['target' => 'float', 'achieved' => 'float'];
}
