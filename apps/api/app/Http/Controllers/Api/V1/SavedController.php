<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MessageResource;
use App\Models\Bookmark;
use Illuminate\Http\Request;

class SavedController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $bookmarks = Bookmark::query()
            ->where('user_id', $user->id)
            ->with([
                'message.sender',
                'message.attachments',
                'message.reactions',
                'message.bookmarks',
                'message.replyTo',
                'message.conversation.users',
            ])
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->filter(fn (Bookmark $bookmark) => $bookmark->message !== null);

        return response()->json([
            'data' => $bookmarks
                ->map(fn (Bookmark $bookmark) => [
                    'saved_at' => $bookmark->created_at?->toIso8601String(),
                    'conversation' => [
                        'id' => $bookmark->message->conversation?->id,
                        'type' => $bookmark->message->conversation?->type,
                        'title' => $bookmark->message->conversation?->title,
                    ],
                    'message' => (new MessageResource($bookmark->message))->toArray($request),
                ])
                ->values(),
        ]);
    }
}
