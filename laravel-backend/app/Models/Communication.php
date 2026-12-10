<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Communication extends Model
{
    protected $fillable = ['user_id', 'to_email', 'subject', 'message', 'folder', 'read'];
    protected $casts = ['read' => 'boolean'];
}
