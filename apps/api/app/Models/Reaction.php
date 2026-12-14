<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Reaction extends Model
{
    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['message_id', 'user_id', 'emoji'];

    protected static function booted(): void
    {
        static::creating(function (Reaction $reaction) {
            $reaction->id ??= (string) Str::ulid();
        });
    }

    public function message()
    {
        return $this->belongsTo(Message::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
