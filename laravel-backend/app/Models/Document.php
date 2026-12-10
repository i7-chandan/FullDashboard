<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Document extends Model
{
    protected $fillable = [
        'client_id', 'employee_id', 'name', 'category', 'client', 'project',
        'file_name', 'file_type', 'file_size', 'size_bytes', 'upload_date', 'storage_path', 'data_url',
    ];
}
