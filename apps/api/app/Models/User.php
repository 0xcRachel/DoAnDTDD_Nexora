<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'username',
        'email',
        'display_name',
        'avatar_path',
        'bio',
        'status',
        'is_moderator',
        'password',
        'last_seen_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'is_moderator',
        'email',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'is_moderator' => 'boolean',
            'password' => 'hashed',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (User $user) {
            $user->id ??= (string) Str::ulid();
        });
    }

    public function settings(): HasOne
    {
        return $this->hasOne(UserSetting::class);
    }

    public function memberships(): HasMany
    {
        return $this->hasMany(ConversationMember::class);
    }

    public function conversations(): BelongsToMany
    {
        return $this->belongsToMany(Conversation::class, 'conversation_members')
            ->withPivot(['role', 'joined_at', 'left_at', 'last_read_seq', 'pinned_at', 'archived_at', 'muted_until'])
            ->withTimestamps();
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    public function friendshipRequests(): HasMany
    {
        return $this->hasMany(Friendship::class, 'requester_id');
    }

    public function friendshipReceipts(): HasMany
    {
        return $this->hasMany(Friendship::class, 'recipient_id');
    }

    public function blocksMade(): HasMany
    {
        return $this->hasMany(Block::class, 'blocker_id');
    }

    public function blocksReceived(): HasMany
    {
        return $this->hasMany(Block::class, 'blocked_id');
    }

    public function settingsOrDefault(): UserSetting
    {
        return $this->settings ?? new UserSetting([
            'user_id' => $this->id,
            'theme' => 'system',
            'locale' => 'vi',
            'timezone' => 'Asia/Ho_Chi_Minh',
            'presence_visibility' => 'friends',
            'read_receipts' => true,
            'notification_preferences' => [
                'desktop' => true,
                'sound' => true,
                'mentions_only' => false,
            ],
        ]);
    }

    public function isBlockedBy(User $other): bool
    {
        return Block::query()
            ->where('blocker_id', $other->id)
            ->where('blocked_id', $this->id)
            ->exists();
    }

    public function hasBlocked(User $other): bool
    {
        return Block::query()
            ->where('blocker_id', $this->id)
            ->where('blocked_id', $other->id)
            ->exists();
    }

    public function isFriendsWith(User $other): bool
    {
        return Friendship::between($this->id, $other->id)->accepted()->exists();
    }
}
