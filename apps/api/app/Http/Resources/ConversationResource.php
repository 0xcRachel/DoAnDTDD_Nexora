<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class ConversationResource extends JsonResource
{
    public static $wrap = null;

    public static ?string $viewerId = null;

    public function toArray(Request $request): array
    {
        $viewer = self::$viewerId;
        $membership = $this->members->firstWhere('user_id', $viewer);

        $partner = null;
        if ($this->type === 'dm') {
            $partnerUser = $this->users->first(fn ($user) => $user->id !== $viewer);
            $partner = $partnerUser ? (new UserResource($partnerUser))->toArray($request) : null;
        }

        $lastMessage = $this->whenLoaded('latestMessage', function () {
            if (! $this->latestMessage) {
                return null;
            }

            return [
                'id' => $this->latestMessage->id,
                'seq' => (int) $this->latestMessage->seq,
                'body' => $this->latestMessage->deleted_at ? null : $this->latestMessage->body,
                'type' => $this->latestMessage->type,
                'sender_id' => $this->latestMessage->sender_id,
                'created_at' => $this->latestMessage->created_at?->toIso8601String(),
            ];
        });

        $lastSeq = $this->latestMessage?->seq ?? 0;
        $readSeq = $membership?->last_read_seq ?? 0;

        return [
            'id' => $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'avatar_url' => $this->avatar_path ? Storage::disk('public')->url($this->avatar_path) : null,
            'owner_id' => $this->owner_id,
            'dm_partner' => $partner,
            'members' => $this->when($this->type !== 'dm', function () {
                return $this->users->map(fn ($user) => array_merge(
                    (new UserResource($user))->toArray(request()),
                    ['role' => $user->pivot->role],
                ));
            }),
            'member_count' => $this->whenCounted('members', fn () => $this->members_count),
            'last_message' => $lastMessage,
            'unread_count' => max(0, (int) $lastSeq - (int) $readSeq),
            'next_seq' => (int) $this->next_seq,
            'last_read_seq' => (int) $readSeq,
            'role' => $membership?->role,
            'pinned_at' => $membership?->pinned_at?->toIso8601String(),
            'archived_at' => $membership?->archived_at?->toIso8601String(),
            'muted_until' => $membership?->muted_until?->toIso8601String(),
            'history_policy' => $this->history_policy,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
