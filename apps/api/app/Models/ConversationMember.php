<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ConversationMember extends Model
{
    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'conversation_id',
        'user_id',
        'role',
        'joined_at',
        'left_at',
        'last_read_seq',
        'pinned_at',
        'archived_at',
        'muted_until',
    ];

    protected function casts(): array
    {
        return [
            'joined_at' => 'datetime',
            'left_at' => 'datetime',
            'pinned_at' => 'datetime',
            'archived_at' => 'datetime',
            'muted_until' => 'datetime',
            'last_read_seq' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (ConversationMember $member) {
            $member->id ??= (string) Str::ulid();
            $member->joined_at ??= now();
        });
    }

    public function conversation()
    {
        return $this->belongsTo(Conversation::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
