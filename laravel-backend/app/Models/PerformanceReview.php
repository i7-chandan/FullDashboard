<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PerformanceReview extends Model
{
    protected $fillable = [
        'employee_id', 'review_date', 'period', 'productivity', 'quality',
        'attendance', 'communication', 'goals', 'feedback', 'status',
    ];
}
