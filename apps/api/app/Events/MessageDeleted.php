<?php

namespace App\Events;

class MessageDeleted extends ConversationEvent
{
    public function __construct(string $conversationId, int $seq, string $messageId)
    {
        parent::__construct($conversationId, 'message.deleted', [
            'message_id' => $messageId,
            'deleted_at' => now()->toIso8601String(),
        ], $seq);
    }

    public function broadcastAs(): string
    {
        return 'message.deleted';
    }
}
