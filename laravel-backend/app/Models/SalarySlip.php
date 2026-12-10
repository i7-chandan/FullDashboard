<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SalarySlip extends Model
{
    protected $fillable = [
        'employee_id', 'employee_code', 'employee_name', 'designation', 'department',
        'month', 'working_days', 'paid_days', 'basic_salary', 'hra', 'allowances',
        'bonus', 'deductions', 'tax', 'gross_salary', 'total_deductions', 'net_salary',
        'payment_date', 'currency', 'notes',
    ];
}
