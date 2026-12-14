<?php

use App\Models\ConversationMember;
use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Broadcast Channels
|--------------------------------------------------------------------------
|
| Channel authorization runs on the API and is called by the web app through
| the Vite proxy at /broadcasting/auth, so the Sanctum session cookie is
| present on the request.
|
*/

Broadcast::channel('conversation.{conversationId}', function ($user, string $conversationId) {
    return ConversationMember::query()
        ->where('conversation_id', $conversationId)
        ->where('user_id', $user->id)
        ->whereNull('left_at')
        ->exists();
});

Broadcast::channel('user.{userId}', function ($user, string $userId) {
    return (string) $user->id === (string) $userId;
});
