<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MessageResource;
use App\Models\ConversationMember;
use App\Models\Message;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function messages(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'q' => ['required', 'string', 'min:2', 'max:120'],
            'conversation_id' => ['sometimes', 'string'],
        ]);

        $conversationIds = ConversationMember::query()
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->pluck('conversation_id');

        if (! empty($data['conversation_id'])) {
            abort_unless($conversationIds->contains($data['conversation_id']), 403, 'Bạn không thuộc hội thoại này.');
            $conversationIds = collect([$data['conversation_id']]);
        }

        $messages = Message::query()
            ->whereIn('conversation_id', $conversationIds)
            ->whereNull('deleted_at')
            ->where('body', 'like', '%'.$data['q'].'%')
            ->with(['sender', 'attachments', 'reactions', 'bookmarks', 'replyTo', 'conversation'])
            ->orderByDesc('created_at')
            ->limit(40)
            ->get();

        return response()->json([
            'data' => $messages->map(fn (Message $message) => array_merge(
                (new MessageResource($message))->toArray($request),
                [
                    'conversation' => [
                        'id' => $message->conversation?->id,
                        'type' => $message->conversation?->type,
                        'title' => $message->conversation?->title,
                    ],
                ],
            ))->values(),
        ]);
    }
}
