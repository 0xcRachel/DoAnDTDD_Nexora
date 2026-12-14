<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Conversation extends Model
{
    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'type',
        'title',
        'avatar_path',
        'owner_id',
        'dm_pair_key',
        'next_seq',
        'history_policy',
    ];

    protected function casts(): array
    {
        return ['next_seq' => 'integer'];
    }

    protected static function booted(): void
    {
        static::creating(function (Conversation $conversation) {
            $conversation->id ??= (string) Str::ulid();
        });
    }

    public static function dmPairKey(string $a, string $b): string
    {
        $ids = [$a, $b];
        sort($ids);

        return 'dm:'.$ids[0].':'.$ids[1];
    }

    public function members()
    {
        return $this->hasMany(ConversationMember::class);
    }

    public function activeMembers()
    {
        return $this->hasMany(ConversationMember::class)->whereNull('left_at');
    }

    public function users()
    {
        return $this->belongsToMany(User::class, 'conversation_members')
            ->withPivot(['role', 'last_read_seq', 'left_at'])
            ->withTimestamps();
    }

    public function messages()
    {
        return $this->hasMany(Message::class);
    }

    public function latestMessage()
    {
        return $this->hasOne(Message::class)->latestOfMany('seq');
    }

    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }
}
