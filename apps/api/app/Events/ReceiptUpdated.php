<?php

namespace App\Events;

class ReceiptUpdated extends ConversationEvent
{
    public function __construct(string $conversationId, string $userId, int $lastReadSeq)
    {
        parent::__construct($conversationId, 'receipt.updated', [
            'user_id' => $userId,
            'last_read_seq' => $lastReadSeq,
        ], $lastReadSeq);
    }

    public function broadcastAs(): string
    {
        return 'receipt.updated';
    }
}
