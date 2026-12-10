<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payroll extends Model
{
    protected $fillable = [
        'employee_id', 'employee_name', 'month', 'salary_type', 'basic_salary',
        'bonus', 'deductions', 'net_salary', 'currency', 'payment_date', 'status', 'notes',
    ];
    protected $casts = ['basic_salary' => 'float', 'bonus' => 'float', 'deductions' => 'float', 'net_salary' => 'float'];
}
