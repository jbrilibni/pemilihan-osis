<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VoterToken extends Model
{
    use HasFactory;

    protected $fillable = [
        'token',
        'class',
        'is_used',
        'voted_at',
    ];

    protected function casts(): array
    {
        return [
            'is_used' => 'boolean',
            'voted_at' => 'datetime',
        ];
    }
}
