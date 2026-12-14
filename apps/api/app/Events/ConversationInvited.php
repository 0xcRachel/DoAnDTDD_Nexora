<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Support\Str;

/**
 * Tells one user a conversation exists (new group, new DM, added to a group)
 * on their personal channel, because they cannot yet listen to the
 * conversation channel itself.
 */
class ConversationInvited implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(
        public string $userId,
        public string $conversationId,
        public ?string $title = null,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('user.'.$this->userId)];
    }

    public function broadcastAs(): string
    {
        return 'conversation.invited';
    }

    public function broadcastWith(): array
    {
        return [
            'event_id' => (string) Str::ulid(),
            'type' => 'conversation.invited',
            'conversation_id' => $this->conversationId,
            'payload' => [
                'conversation_id' => $this->conversationId,
                'title' => $this->title,
            ],
            'occurred_at' => now()->toIso8601String(),
        ];
    }
}
