<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class UserResource extends JsonResource
{
    public static $wrap = null;

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'username' => $this->username,
            'display_name' => $this->display_name,
            'avatar_url' => $this->avatar_path ? Storage::disk('public')->url($this->avatar_path) : null,
            'bio' => $this->bio,
            'status' => $this->status,
            'is_online' => $this->last_seen_at !== null && $this->last_seen_at->greaterThan(now()->subMinutes(2)),
            'last_seen_at' => $this->last_seen_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }

    /**
     * Self view adds private fields that must never leak to other members.
     */
    public static function self($user, ?array $extra = []): array
    {
        $resource = (new self($user))->toArray(request());

        return array_merge($resource, [
            'email' => $user->email,
            'email_verified' => $user->email_verified_at !== null,
            'is_moderator' => (bool) $user->is_moderator,
            'settings' => $user->settingsOrDefault(),
        ], $extra);
    }
}
