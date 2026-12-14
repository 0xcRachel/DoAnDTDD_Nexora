<?php

namespace App\Events;

use App\Http\Resources\MessageResource;
use App\Models\Message;

class MessageCreated extends ConversationEvent
{
    public function __construct(Message $message)
    {
        // Broadcast payload is viewer-neutral; each client keeps its own reactions/bookmarks.
        $previousViewer = MessageResource::$viewerId;
        MessageResource::$viewerId = null;

        try {
            $payload = (new MessageResource($message->loadMissing(['sender', 'attachments', 'reactions', 'bookmarks', 'replyTo'])))->toArray(request());
        } finally {
            MessageResource::$viewerId = $previousViewer;
        }

        parent::__construct(
            $message->conversation_id,
            'message.created',
            ['message' => $payload],
            (int) $message->seq,
        );
    }

    public function broadcastAs(): string
    {
        return 'message.created';
    }
}
