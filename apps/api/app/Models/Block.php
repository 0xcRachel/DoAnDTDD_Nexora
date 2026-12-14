<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Block extends Model
{
    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['blocker_id', 'blocked_id'];

    protected static function booted(): void
    {
        static::creating(function (Block $block) {
            $block->id ??= (string) Str::ulid();
        });
    }

    public function blocker()
    {
        return $this->belongsTo(User::class, 'blocker_id');
    }

    public function blocked()
    {
        return $this->belongsTo(User::class, 'blocked_id');
    }
}
