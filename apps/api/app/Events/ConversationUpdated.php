<?php

namespace App\Events;

class ConversationUpdated extends ConversationEvent
{
    public function __construct(string $conversationId, array $payload)
    {
        parent::__construct($conversationId, 'conversation.updated', $payload);
    }

    public function broadcastAs(): string
    {
        return 'conversation.updated';
    }
}
