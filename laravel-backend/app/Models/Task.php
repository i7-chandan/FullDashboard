<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Task extends Model
{
    protected $fillable = [
        'project_id',
        'client_id',
        'title',
        'description',
        'client',
        'assigned_to',
        'priority',
        'status',
        'due_date',
    ];
}
