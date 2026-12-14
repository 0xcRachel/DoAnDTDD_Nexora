<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Friendship extends Model
{
    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['requester_id', 'recipient_id', 'pair_key', 'status'];

    protected static function booted(): void
    {
        static::creating(function (Friendship $friendship) {
            $friendship->id ??= (string) Str::ulid();
            $friendship->pair_key ??= self::pairKey($friendship->requester_id, $friendship->recipient_id);
        });
    }

    public static function pairKey(string $a, string $b): string
    {
        $ids = [$a, $b];
        sort($ids);

        return $ids[0].':'.$ids[1];
    }

    public function scopeBetween(Builder $query, string $a, string $b): Builder
    {
        return $query->where('pair_key', self::pairKey($a, $b));
    }

    public function scopeAccepted(Builder $query): Builder
    {
        return $query->where('status', 'accepted');
    }

    public function requester()
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    public function recipient()
    {
        return $this->belongsTo(User::class, 'recipient_id');
    }
}
