<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    protected $fillable = [
        'employee_code',
        'user_id',
        'name',
        'email',
        'phone',
        'role',
        'department',
        'employment_type',
        'payment_type',
        'currency',
        'pay_rate',
        'start_date',
        'status',
    ];

    protected $casts = [
        'pay_rate' => 'float',
    ];
}
