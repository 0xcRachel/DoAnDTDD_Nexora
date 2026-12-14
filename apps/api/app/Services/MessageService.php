<?php

namespace App\Services;

use App\Events\MessageCreated;
use App\Events\MessageDeleted;
use App\Events\MessageUpdated;
use App\Events\NotificationCreated;
use App\Models\Attachment;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Notification;
use App\Models\OutboxEvent;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MessageService
{
    /**
     * @return array{message: Message, created: bool}
     */
    public function send(Conversation $conversation, User $sender, array $attributes): array
    {
        $clientId = $attributes['client_id'] ?? null;

        $result = DB::transaction(function () use ($conversation, $sender, $attributes, $clientId) {
            /** @var Conversation $locked */
            $locked = Conversation::query()->whereKey($conversation->id)->lockForUpdate()->firstOrFail();

            if ($clientId !== null) {
                $existing = Message::query()
                    ->where('conversation_id', $locked->id)
                    ->where('sender_id', $sender->id)
                    ->where('client_id', $clientId)
                    ->first();

                if ($existing !== null) {
                    return ['message' => $existing, 'created' => false, 'event' => null];
                }
            }

            $attachmentIds = $attributes['attachment_ids'] ?? [];

            $attachments = collect();
            if ($attachmentIds !== []) {
                $attachments = Attachment::query()
                    ->whereIn('id', $attachmentIds)
                    ->where('uploader_id', $sender->id)
                    ->where('conversation_id', $locked->id)
                    ->whereNull('message_id')
                    ->lockForUpdate()
                    ->get();

                if ($attachments->count() !== count($attachmentIds)) {
                    throw ValidationException::withMessages([
                        'attachment_ids' => 'Tệp đính kèm không hợp lệ hoặc đã được sử dụng.',
                    ]);
                }
            }

            if ($attributes['reply_to_id'] ?? null) {
                $replyOk = Message::query()
                    ->whereKey($attributes['reply_to_id'])
                    ->where('conversation_id', $locked->id)
                    ->exists();

                if (! $replyOk) {
                    throw ValidationException::withMessages([
                        'reply_to_id' => 'Tin nhắn được trả lời không tồn tại trong hội thoại này.',
                    ]);
                }
            }

            $seq = (int) $locked->next_seq;
            $locked->next_seq = $seq + 1;
            $locked->save();

            $message = Message::query()->create([
                'conversation_id' => $locked->id,
                'sender_id' => $sender->id,
                'client_id' => $clientId,
                'seq' => $seq,
                'type' => $attributes['type'] ?? 'text',
                'body' => $attributes['body'] ?? null,
                'reply_to_id' => $attributes['reply_to_id'] ?? null,
            ]);

            if ($attachments->isNotEmpty()) {
                Attachment::query()->whereIn('id', $attachments->pluck('id'))->update(['message_id' => $message->id]);
            }

            $event = OutboxEvent::query()->create([
                'event_type' => 'message.created',
                'payload' => [
                    'conversation_id' => $locked->id,
                    'message_id' => $message->id,
                    'seq' => $seq,
                ],
            ]);

            return ['message' => $message, 'created' => true, 'event' => $event];
        });

        /** @var Message $message */
        $message = $result['message'];

        if ($result['created']) {
            event(new MessageCreated($message));
            $this->markPublished($result['event']);
            $this->notifyRecipients($conversation, $message, $sender);
        }

        return ['message' => $message, 'created' => (bool) $result['created']];
    }

    public function edit(Message $message, User $actor, string $body): Message
    {
        if ($message->sender_id !== $actor->id) {
            abort(403, 'Chỉ người gửi mới được sửa tin nhắn.');
        }

        if ($message->isDeleted()) {
            abort(409, 'Tin nhắn đã bị xoá.');
        }

        $message->body = $body;
        $message->edited_at = now();
        $message->save();

        event(new MessageUpdated($message));

        return $message;
    }

    public function delete(Message $message, User $actor): Message
    {
        $isModerator = $actor->is_moderator;
        if ($message->sender_id !== $actor->id && ! $isModerator) {
            abort(403, 'Bạn không thể xoá tin nhắn này.');
        }

        if (! $message->isDeleted()) {
            $message->forceFill([
                'body' => null,
                'type' => 'deleted',
                'deleted_at' => now(),
            ])->save();
        }

        event(new MessageDeleted($message->conversation_id, (int) $message->seq, $message->id));

        return $message;
    }

    private function notifyRecipients(Conversation $conversation, Message $message, User $sender): void
    {
        $conversation = $conversation->fresh(['activeMembers.user']);

        $recipients = $conversation->activeMembers
            ->filter(fn ($member) => $member->user_id !== $sender->id)
            ->filter(function ($member) use ($sender) {
                $prefs = $member->user?->settingsOrDefault()->notification_preferences ?? [];
                if (($prefs['mentions_only'] ?? false) && $conversation->type !== 'dm') {
                    return str_contains((string) $message->body, '@'.$member->user?->username);
                }

                return true;
            });

        foreach ($recipients as $member) {
            $notification = Notification::query()->create([
                'user_id' => $member->user_id,
                'type' => $conversation->type === 'dm' ? 'message.dm' : 'message.group',
                'data' => [
                    'conversation_id' => $conversation->id,
                    'conversation_type' => $conversation->type,
                    'title' => $conversation->type === 'dm' ? $sender->display_name : ($conversation->title ?? 'Nhóm'),
                    'message_id' => $message->id,
                    'seq' => (int) $message->seq,
                    'preview' => mb_substr((string) ($message->body ?? 'Tệp đính kèm'), 0, 120),
                    'sender' => [
                        'id' => $sender->id,
                        'display_name' => $sender->display_name,
                        'username' => $sender->username,
                    ],
                ],
            ]);

            event(new NotificationCreated($notification));
        }
    }

    private function markPublished(?OutboxEvent $event): void
    {
        if ($event === null) {
            return;
        }

        $event->forceFill([
            'published_at' => now(),
            'attempts' => $event->attempts + 1,
        ])->save();
    }
}
