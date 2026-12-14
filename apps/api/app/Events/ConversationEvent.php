<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Base realtime envelope: {event_id,type,conversation_id,seq,payload,occurred_at}.
 */
abstract class ConversationEvent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(
        public string $conversationId,
        public string $type,
        public array $payload,
        public ?int $seq = null,
    ) {}

    abstract public function broadcastAs(): string;

    public function broadcastOn(): array
    {
        return [new PrivateChannel('conversation.'.$this->conversationId)];
    }

    public function broadcastWith(): array
    {
        return [
            'event_id' => (string) \Illuminate\Support\Str::ulid(),
            'type' => $this->type,
            'conversation_id' => $this->conversationId,
            'seq' => $this->seq,
            'payload' => $this->payload,
            'occurred_at' => now()->toIso8601String(),
        ];
    }
}
