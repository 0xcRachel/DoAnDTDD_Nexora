<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\ConversationInvited;
use App\Events\ConversationUpdated;
use App\Events\ReceiptUpdated;
use App\Events\TypingChanged;
use App\Http\Controllers\Api\V1\Concerns\ResolvesMembership;
use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\ConversationMember;
use App\Models\Message;
use App\Models\User;
use App\Services\MessageService;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ConversationController extends Controller
{
    use ResolvesMembership;

    public function index(Request $request)
    {
        $user = $request->user();

        $ids = ConversationMember::query()
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->pluck('conversation_id');

        $conversations = Conversation::query()
            ->whereIn('id', $ids)
            ->with(['users', 'members', 'latestMessage.sender'])
            ->withCount('activeMembers as members_count')
            ->orderByDesc('updated_at')
            ->get();

        return ConversationResource::collection($conversations);
    }

    public function store(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'title' => ['required', 'string', 'min:2', 'max:120'],
            'member_ids' => ['sometimes', 'array', 'max:100'],
            'member_ids.*' => ['string', 'exists:users,id'],
            'avatar' => ['sometimes', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        $memberIds = collect($data['member_ids'] ?? [])
            ->reject(fn ($id) => $id === $user->id)
            ->unique()
            ->values();

        $avatarPath = $request->hasFile('avatar')
            ? $request->file('avatar')->store('conversations', 'public')
            : null;

        $conversation = DB::transaction(function () use ($user, $data, $memberIds, $avatarPath) {
            $conversation = Conversation::query()->create([
                'type' => 'group',
                'title' => $data['title'],
                'owner_id' => $user->id,
                'avatar_path' => $avatarPath,
                'next_seq' => 1,
            ]);

            ConversationMember::query()->create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'role' => 'owner',
            ]);

            foreach ($memberIds as $memberId) {
                ConversationMember::query()->create([
                    'conversation_id' => $conversation->id,
                    'user_id' => $memberId,
                    'role' => 'member',
                ]);
            }

            return $conversation;
        });

        $conversation->load(['users', 'members', 'latestMessage.sender']);
        $conversation->loadCount('activeMembers as members_count');

        foreach ($conversation->members as $member) {
            event(new ConversationInvited($member->user_id, $conversation->id, $conversation->title));
        }

        return (new ConversationResource($conversation))->response()->setStatusCode(201);
    }

    public function show(Request $request, Conversation $conversation)
    {
        $this->membership($conversation, $request->user());

        $conversation->load(['users', 'members', 'latestMessage.sender']);
        $conversation->loadCount('activeMembers as members_count');

        return new ConversationResource($conversation);
    }

    public function update(Request $request, Conversation $conversation)
    {
        $this->requireGroup($conversation);
        $this->requireManager($conversation, $request->user());

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'min:2', 'max:120'],
            'avatar' => ['sometimes', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        if ($request->hasFile('avatar')) {
            if ($conversation->avatar_path) {
                Storage::disk('public')->delete($conversation->avatar_path);
            }
            $data['avatar_path'] = $request->file('avatar')->store('conversations', 'public');
        }

        unset($data['avatar']);
        $conversation->fill($data)->save();

        event(new ConversationUpdated($conversation->id, [
            'title' => $conversation->title,
            'avatar_path' => $conversation->avatar_path,
        ]));

        $conversation->load(['users', 'members', 'latestMessage.sender']);
        $conversation->loadCount('activeMembers as members_count');

        return new ConversationResource($conversation);
    }

    /**
     * Leave a group or archive a DM for the current user.
     */
    public function destroy(Request $request, Conversation $conversation)
    {
        $user = $request->user();
        $member = $this->membership($conversation, $user);

        if ($conversation->type === 'dm') {
            $member->forceFill(['archived_at' => now()])->save();

            return response()->json(['message' => 'Đã lưu trữ hội thoại.']);
        }

        $member->forceFill(['left_at' => now()])->save();

        if ($conversation->owner_id === $user->id) {
            $next = ConversationMember::query()
                ->where('conversation_id', $conversation->id)
                ->whereNull('left_at')
                ->orderByRaw("CASE role WHEN 'admin' THEN 0 ELSE 1 END")
                ->orderBy('joined_at')
                ->first();

            if ($next) {
                $next->forceFill(['role' => 'owner'])->save();
                $conversation->forceFill(['owner_id' => $next->user_id])->save();
            }
        }

        event(new ConversationUpdated($conversation->id, [
            'member_left' => $user->id,
        ]));

        return response()->json(['message' => 'Đã rời nhóm.']);
    }

    public function createDm(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'user_id' => ['required', 'string', 'exists:users,id'],
        ]);

        abort_if($data['user_id'] === $user->id, 422, 'Không thể tạo hội thoại với chính mình.');

        /** @var User $other */
        $other = User::query()->findOrFail($data['user_id']);

        abort_if(
            $other->hasBlocked($user) || $user->hasBlocked($other),
            403,
            'Không thể bắt đầu hội thoại với người dùng này.',
        );

        $key = Conversation::dmPairKey($user->id, $other->id);
        $conversation = Conversation::query()->where('dm_pair_key', $key)->first();
        $created = false;

        if ($conversation === null) {
            try {
                $conversation = DB::transaction(function () use ($user, $other, $key) {
                    $conversation = Conversation::query()->create([
                        'type' => 'dm',
                        'dm_pair_key' => $key,
                        'next_seq' => 1,
                    ]);

                    ConversationMember::query()->create([
                        'conversation_id' => $conversation->id,
                        'user_id' => $user->id,
                        'role' => 'member',
                    ]);

                    ConversationMember::query()->create([
                        'conversation_id' => $conversation->id,
                        'user_id' => $other->id,
                        'role' => 'member',
                    ]);

                    return $conversation;
                });
                $created = true;
            } catch (QueryException $e) {
                $conversation = Conversation::query()->where('dm_pair_key', $key)->firstOrFail();
            }
        }

        if ($created) {
            event(new ConversationInvited($other->id, $conversation->id, $user->display_name));
        }

        $conversation->load(['users', 'members', 'latestMessage.sender']);
        $conversation->loadCount('activeMembers as members_count');

        return (new ConversationResource($conversation))->response()->setStatusCode($created ? 201 : 200);
    }

    public function messages(Request $request, Conversation $conversation)
    {
        $this->membership($conversation, $request->user());

        $limit = max(1, min(80, (int) $request->query('limit', 40)));
        $before = (int) $request->query('before', 0);

        $query = Message::query()
            ->where('conversation_id', $conversation->id)
            ->with(['sender', 'attachments', 'reactions', 'bookmarks', 'replyTo'])
            ->orderByDesc('seq')
            ->limit($limit + 1);

        if ($before > 0) {
            $query->where('seq', '<', $before);
        }

        $rows = $query->get();
        $hasMore = $rows->count() > $limit;

        $messages = $rows->take($limit)->reverse()->values();

        return response()->json([
            'data' => MessageResource::collection($messages),
            'meta' => [
                'has_more' => $hasMore,
                'oldest_seq' => $messages->first()?->seq,
                'newest_seq' => $messages->last()?->seq,
            ],
        ]);
    }

    public function send(Request $request, Conversation $conversation, MessageService $service)
    {
        $user = $request->user();
        $member = $this->membership($conversation, $user);

        abort_if(
            $member->muted_until !== null && $member->muted_until->isFuture(),
            403,
            'Bạn đang bị tắt tiếng trong hội thoại này.',
        );

        $data = $request->validate([
            'client_id' => ['sometimes', 'nullable', 'uuid'],
            'type' => ['sometimes', 'string', 'in:text,image,file'],
            'body' => ['sometimes', 'nullable', 'string', 'max:8000'],
            'reply_to_id' => ['sometimes', 'nullable', 'string', 'exists:messages,id'],
            'attachment_ids' => ['sometimes', 'array', 'max:10'],
            'attachment_ids.*' => ['string', 'exists:attachments,id'],
        ]);

        $type = $data['type'] ?? 'text';
        $body = trim((string) ($data['body'] ?? ''));

        if ($type === 'text' && $body === '' && empty($data['attachment_ids'])) {
            throw ValidationException::withMessages([
                'body' => 'Nội dung tin nhắn không được để trống.',
            ]);
        }

        $result = $service->send($conversation, $user, [
            'client_id' => $data['client_id'] ?? null,
            'type' => $type,
            'body' => $body === '' ? null : $body,
            'reply_to_id' => $data['reply_to_id'] ?? null,
            'attachment_ids' => $data['attachment_ids'] ?? [],
        ]);

        /** @var Message $message */
        $message = $result['message'];
        $message->load(['sender', 'attachments', 'reactions', 'bookmarks', 'replyTo']);

        return response()->json([
            'message' => new MessageResource($message),
            'created' => $result['created'],
        ], $result['created'] ? 201 : 200);
    }

    public function read(Request $request, Conversation $conversation)
    {
        $user = $request->user();
        $member = $this->membership($conversation, $user);

        $data = $request->validate([
            'seq' => ['required', 'integer', 'min:0'],
        ]);

        $seq = (int) $data['seq'];

        if ($seq > (int) $member->last_read_seq) {
            $member->forceFill(['last_read_seq' => $seq])->save();

            event(new ReceiptUpdated($conversation->id, $user->id, $seq));
        }

        return response()->json(['last_read_seq' => (int) $member->last_read_seq]);
    }

    public function typing(Request $request, Conversation $conversation)
    {
        $user = $request->user();
        $this->membership($conversation, $user);

        $data = $request->validate([
            'is_typing' => ['required', 'boolean'],
        ]);

        event(new TypingChanged(
            $conversation->id,
            $user->id,
            $user->display_name,
            (bool) $data['is_typing'],
        ));

        return response()->json(['ok' => true]);
    }

    public function addMember(Request $request, Conversation $conversation)
    {
        $this->requireGroup($conversation);
        $this->requireManager($conversation, $request->user());

        $data = $request->validate([
            'user_id' => ['required', 'string', 'exists:users,id'],
        ]);

        $existing = ConversationMember::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $data['user_id'])
            ->first();

        if ($existing !== null && $existing->left_at === null) {
            return response()->json(['message' => 'Thành viên đã ở trong nhóm.']);
        }

        if ($existing !== null) {
            $existing->forceFill(['left_at' => null, 'joined_at' => now()])->save();
        } else {
            ConversationMember::query()->create([
                'conversation_id' => $conversation->id,
                'user_id' => $data['user_id'],
                'role' => 'member',
            ]);
        }

        event(new ConversationInvited($data['user_id'], $conversation->id, $conversation->title));
        event(new ConversationUpdated($conversation->id, ['member_joined' => $data['user_id']]));

        return response()->json(['message' => 'Đã thêm thành viên.']);
    }

    public function removeMember(Request $request, Conversation $conversation, string $userId)
    {
        $this->requireGroup($conversation);
        $this->requireManager($conversation, $request->user());

        abort_if($userId === $conversation->owner_id, 422, 'Không thể xoá chủ nhóm.');

        $member = ConversationMember::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $userId)
            ->whereNull('left_at')
            ->first();

        abort_if($member === null, 404, 'Không tìm thấy thành viên.');

        $member->forceFill(['left_at' => now()])->save();

        event(new ConversationUpdated($conversation->id, ['member_removed' => $userId]));

        return response()->json(['message' => 'Đã xoá thành viên.']);
    }

    public function updateState(Request $request, Conversation $conversation)
    {
        $member = $this->membership($conversation, $request->user());

        $data = $request->validate([
            'pinned' => ['sometimes', 'boolean'],
            'archived' => ['sometimes', 'boolean'],
            'muted_until' => ['sometimes', 'nullable', 'date'],
        ]);

        if (array_key_exists('pinned', $data)) {
            $member->pinned_at = $data['pinned'] ? now() : null;
        }

        if (array_key_exists('archived', $data)) {
            $member->archived_at = $data['archived'] ? now() : null;
        }

        if (array_key_exists('muted_until', $data)) {
            $member->muted_until = $data['muted_until'];
        }

        $member->save();

        return response()->json([
            'pinned_at' => $member->pinned_at?->toIso8601String(),
            'archived_at' => $member->archived_at?->toIso8601String(),
            'muted_until' => $member->muted_until?->toIso8601String(),
        ]);
    }
}
