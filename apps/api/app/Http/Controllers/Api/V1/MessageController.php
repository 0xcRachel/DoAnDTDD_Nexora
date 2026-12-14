<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\ReactionChanged;
use App\Http\Controllers\Api\V1\Concerns\ResolvesMembership;
use App\Http\Controllers\Controller;
use App\Http\Resources\MessageResource;
use App\Models\Bookmark;
use App\Models\Message;
use App\Models\PinnedMessage;
use App\Models\Reaction;
use App\Services\MessageService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MessageController extends Controller
{
    use ResolvesMembership;

    public const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🎉', '🔥', '🙏'];

    public function update(Request $request, Message $message, MessageService $service)
    {
        $this->membership($message->conversation, $request->user());

        $data = $request->validate([
            'body' => ['required', 'string', 'max:8000'],
        ]);

        $message = $service->edit($message, $request->user(), $data['body']);
        $message->load(['sender', 'attachments', 'reactions', 'bookmarks', 'replyTo']);

        return response()->json(['message' => new MessageResource($message)]);
    }

    public function destroy(Request $request, Message $message, MessageService $service)
    {
        $this->membership($message->conversation, $request->user());

        $service->delete($message, $request->user());

        return response()->json(['deleted' => true]);
    }

    public function react(Request $request, Message $message)
    {
        $this->membership($message->conversation, $request->user());

        $data = $request->validate([
            'emoji' => ['required', 'string', 'in:'.implode(',', self::REACTIONS)],
        ]);

        $existing = Reaction::query()
            ->where('message_id', $message->id)
            ->where('user_id', $request->user()->id)
            ->where('emoji', $data['emoji'])
            ->first();

        if ($existing !== null) {
            $existing->delete();
        } else {
            Reaction::query()->create([
                'message_id' => $message->id,
                'user_id' => $request->user()->id,
                'emoji' => $data['emoji'],
            ]);
        }

        $state = $this->reactionState($message, $request->user()->id);

        event(new ReactionChanged($message->conversation_id, (int) $message->seq, $state));

        return response()->json($state);
    }

    public function bookmark(Request $request, Message $message)
    {
        $this->membership($message->conversation, $request->user());

        $existing = Bookmark::query()
            ->where('user_id', $request->user()->id)
            ->where('message_id', $message->id)
            ->first();

        if ($existing !== null) {
            $existing->delete();
            $bookmarked = false;
        } else {
            Bookmark::query()->create([
                'user_id' => $request->user()->id,
                'message_id' => $message->id,
            ]);
            $bookmarked = true;
        }

        return response()->json(['bookmarked' => $bookmarked]);
    }

    public function pin(Request $request, Message $message)
    {
        $user = $request->user();
        $this->membership($message->conversation, $user);

        $existing = PinnedMessage::query()
            ->where('conversation_id', $message->conversation_id)
            ->where('message_id', $message->id)
            ->first();

        if ($existing !== null) {
            $existing->delete();
            $pinned = false;
        } else {
            abort_if($message->isDeleted(), 422, 'Không thể ghim tin nhắn đã xoá.');

            PinnedMessage::query()->create([
                'conversation_id' => $message->conversation_id,
                'message_id' => $message->id,
                'pinned_by' => $user->id,
            ]);
            $pinned = true;
        }

        return response()->json(['pinned' => $pinned]);
    }

    public function pinned(Request $request, \App\Models\Conversation $conversation)
    {
        $this->membership($conversation, $request->user());

        $pins = PinnedMessage::query()
            ->where('conversation_id', $conversation->id)
            ->with(['message.sender', 'message.attachments', 'message.reactions', 'message.bookmarks', 'message.replyTo'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $pins
                ->filter(fn ($pin) => $pin->message !== null)
                ->map(fn ($pin) => [
                    'id' => $pin->id,
                    'pinned_at' => $pin->created_at?->toIso8601String(),
                    'message' => (new MessageResource($pin->message))->toArray($request),
                ])
                ->values(),
        ]);
    }

    private function reactionState(Message $message, string $viewerId): array
    {
        $rows = Reaction::query()
            ->where('message_id', $message->id)
            ->get();

        $reactions = $rows
            ->groupBy('emoji')
            ->map(fn ($group, $emoji) => [
                'emoji' => $emoji,
                'count' => $group->count(),
                'user_ids' => $group->pluck('user_id')->values(),
            ])
            ->values();

        return [
            'message_id' => $message->id,
            'conversation_id' => $message->conversation_id,
            'seq' => (int) $message->seq,
            'reactions' => $reactions,
            'my_reactions' => $rows->where('user_id', $viewerId)->pluck('emoji')->values(),
            'actor_id' => $viewerId,
        ];
    }
}
