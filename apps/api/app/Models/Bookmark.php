<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Bookmark extends Model
{
    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['user_id', 'message_id'];

    protected static function booted(): void
    {
        static::creating(function (Bookmark $bookmark) {
            $bookmark->id ??= (string) Str::ulid();
        });
    }

    public function message()
    {
        return $this->belongsTo(Message::class);
    }
}
