<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class OutboxEvent extends Model
{
    public $timestamps = false;

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['event_type', 'payload', 'attempts', 'published_at', 'created_at', 'available_at'];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'published_at' => 'datetime',
            'created_at' => 'datetime',
            'available_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (OutboxEvent $event) {
            $event->id ??= (string) Str::ulid();
            $event->created_at ??= now();
        });
    }
}
