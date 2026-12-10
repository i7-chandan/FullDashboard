<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TimeEntry extends Model
{
    protected $fillable = ['user_id', 'employee', 'client', 'project', 'date', 'start_time', 'end_time', 'hours', 'billable', 'notes'];
    protected $casts = ['billable' => 'boolean', 'hours' => 'float'];
}
