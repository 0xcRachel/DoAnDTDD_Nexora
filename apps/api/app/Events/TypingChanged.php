<?php

namespace App\Events;

class TypingChanged extends ConversationEvent
{
    public function __construct(string $conversationId, string $userId, string $displayName, bool $isTyping)
    {
        parent::__construct($conversationId, 'typing.changed', [
            'user_id' => $userId,
            'display_name' => $displayName,
            'is_typing' => $isTyping,
        ]);
    }

    public function broadcastAs(): string
    {
        return 'typing.changed';
    }
}
