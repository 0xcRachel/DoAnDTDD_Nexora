<?php

namespace App\Events;

class ReactionChanged extends ConversationEvent
{
    public function __construct(string $conversationId, int $seq, array $state)
    {
        parent::__construct($conversationId, 'reaction.changed', $state, $seq);
    }

    public function broadcastAs(): string
    {
        return 'reaction.changed';
    }
}
