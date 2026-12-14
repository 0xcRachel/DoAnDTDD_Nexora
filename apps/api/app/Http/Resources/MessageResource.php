<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MessageResource extends JsonResource
{
    public static $wrap = null;

    public static ?string $viewerId = null;

    public function toArray(Request $request): array
    {
        $viewer = self::$viewerId;

        $reactions = $this->whenLoaded('reactions', function () {
            return $this->reactions
                ->groupBy('emoji')
                ->map(function ($group, $emoji) {
                    return [
                        'emoji' => $emoji,
                        'count' => $group->count(),
                        'user_ids' => $group->pluck('user_id')->values(),
                    ];
                })
                ->values();
        }, []);

        $mine = $this->whenLoaded('reactions', function () use ($viewer) {
            return $this->reactions
                ->where('user_id', $viewer)
                ->pluck('emoji')
                ->values();
        }, []);

        $bookmarked = $this->whenLoaded('bookmarks', function () use ($viewer) {
            return $this->bookmarks->contains('user_id', $viewer);
        }, false);

        return [
            'id' => $this->id,
            'conversation_id' => $this->conversation_id,
            'sender' => $this->whenLoaded('sender', fn () => $this->sender ? (new UserResource($this->sender))->toArray(request()) : null),
            'sender_id' => $this->sender_id,
            'client_id' => $this->client_id,
            'seq' => (int) $this->seq,
            'type' => $this->type,
            'body' => $this->isDeleted() ? null : $this->body,
            'deleted_at' => $this->deleted_at?->toIso8601String(),
            'edited_at' => $this->edited_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'reply_to' => $this->whenLoaded('replyTo', function () {
                if (! $this->replyTo) {
                    return null;
                }

                return [
                    'id' => $this->replyTo->id,
                    'seq' => (int) $this->replyTo->seq,
                    'body' => $this->replyTo->body,
                    'sender_id' => $this->replyTo->sender_id,
                    'type' => $this->replyTo->type,
                ];
            }),
            'attachments' => AttachmentResource::collection($this->whenLoaded('attachments')),
            'reactions' => $reactions,
            'my_reactions' => $mine,
            'bookmarked' => $bookmarked,
        ];
    }
}
