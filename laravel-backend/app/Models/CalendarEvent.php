<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CalendarEvent extends Model
{
    protected $fillable = ['created_by', 'title', 'type', 'date', 'time', 'end_time', 'client', 'employee', 'notes'];
}
