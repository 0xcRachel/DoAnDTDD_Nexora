<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Message extends Model
{
    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'conversation_id',
        'sender_id',
        'client_id',
        'seq',
        'type',
        'body',
        'reply_to_id',
        'edited_at',
        'deleted_at',
    ];

    protected function casts(): array
    {
        return [
            'seq' => 'integer',
            'edited_at' => 'datetime',
            'deleted_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Message $message) {
            $message->id ??= (string) Str::ulid();
        });
    }

    public function conversation()
    {
        return $this->belongsTo(Conversation::class);
    }

    public function sender()
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function replyTo()
    {
        return $this->belongsTo(Message::class, 'reply_to_id');
    }

    public function attachments()
    {
        return $this->hasMany(Attachment::class);
    }

    public function reactions()
    {
        return $this->hasMany(Reaction::class);
    }

    public function bookmarks()
    {
        return $this->hasMany(Bookmark::class);
    }

    public function scopeBefore(Builder $query, ?int $seq): Builder
    {
        return $seq ? $query->where('seq', '<', $seq) : $query;
    }

    public function scopeAfter(Builder $query, ?int $seq): Builder
    {
        return $seq ? $query->where('seq', '>', $seq) : $query;
    }

    public function isDeleted(): bool
    {
        return $this->deleted_at !== null;
    }
}
