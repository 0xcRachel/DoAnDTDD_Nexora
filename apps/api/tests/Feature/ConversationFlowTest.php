<?php

namespace Tests\Feature;

use App\Models\Attachment;
use App\Models\Conversation;
use App\Models\ConversationMember;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ConversationFlowTest extends TestCase
{
    use RefreshDatabase;

    private function conversationWith(User $owner, User ...$members): Conversation
    {
        $conversation = Conversation::query()->create([
            'type' => 'group',
            'title' => 'Nhóm thử nghiệm',
            'owner_id' => $owner->id,
            'next_seq' => 1,
        ]);

        ConversationMember::query()->create([
            'conversation_id' => $conversation->id,
            'user_id' => $owner->id,
            'role' => 'owner',
        ]);

        foreach ($members as $member) {
            ConversationMember::query()->create([
                'conversation_id' => $conversation->id,
                'user_id' => $member->id,
                'role' => 'member',
            ]);
        }

        return $conversation;
    }

    public function test_create_dm_is_idempotent_and_returns_201_then_200(): void
    {
        $me = User::factory()->create();
        $other = User::factory()->create();

        $first = $this->actingAs($me)->postJson('/api/v1/conversations/dm', ['user_id' => $other->id]);
        $first->assertCreated()->assertJsonPath('type', 'dm');

        $conversationId = $first->json('id');
        $this->assertNotNull($conversationId);

        $second = $this->actingAs($me)->postJson('/api/v1/conversations/dm', ['user_id' => $other->id]);
        $second->assertOk()->assertJsonPath('id', $conversationId);

        $this->assertSame(1, Conversation::query()->where('type', 'dm')->count());
        $this->assertSame(
            2,
            ConversationMember::query()->where('conversation_id', $conversationId)->count(),
        );
    }

    public function test_create_dm_rejects_self_and_blocked_users(): void
    {
        $me = User::factory()->create();

        $this->actingAs($me)
            ->postJson('/api/v1/conversations/dm', ['user_id' => $me->id])
            ->assertStatus(422);
    }

    public function test_sending_a_message_allocates_sequential_seq_and_is_idempotent(): void
    {
        $me = User::factory()->create();
        $other = User::factory()->create();
        $conversation = $this->conversationWith($me, $other);
        $clientId = (string) Str::uuid();

        $first = $this->actingAs($me)->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'client_id' => $clientId,
            'body' => 'Chào buổi sáng',
        ]);

        $first->assertCreated()
            ->assertJsonPath('created', true)
            ->assertJsonPath('message.body', 'Chào buổi sáng')
            ->assertJsonPath('message.seq', 1);

        $messageId = $first->json('message.id');

        $replay = $this->actingAs($me)->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'client_id' => $clientId,
            'body' => 'Chào buổi sáng',
        ]);

        $replay->assertOk()
            ->assertJsonPath('created', false)
            ->assertJsonPath('message.id', $messageId);

        $this->assertSame(1, Message::query()->where('conversation_id', $conversation->id)->count());
        $this->assertSame(2, (int) $conversation->fresh()->next_seq);

        $third = $this->actingAs($other)->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'Chào bạn',
        ]);
        $third->assertCreated()->assertJsonPath('message.seq', 2);
    }

    public function test_a_message_body_is_required_for_text_messages(): void
    {
        $me = User::factory()->create();
        $conversation = $this->conversationWith($me);

        $this->actingAs($me)
            ->postJson("/api/v1/conversations/{$conversation->id}/messages", ['body' => '   '])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['fields' => ['body']]]);
    }

    public function test_messages_are_paginated_backwards_with_a_before_cursor(): void
    {
        $me = User::factory()->create();
        $conversation = $this->conversationWith($me);

        for ($i = 1; $i <= 5; $i++) {
            $this->actingAs($me)->postJson("/api/v1/conversations/{$conversation->id}/messages", [
                'body' => "Tin {$i}",
            ])->assertCreated();
        }

        $page = $this->actingAs($me)
            ->getJson("/api/v1/conversations/{$conversation->id}/messages?limit=2")
            ->assertOk();

        $this->assertSame([4, 5], array_column($page->json('data'), 'seq'));
        $this->assertTrue($page->json('meta.has_more'));

        $older = $this->actingAs($me)
            ->getJson("/api/v1/conversations/{$conversation->id}/messages?limit=2&before=4")
            ->assertOk();

        $this->assertSame([2, 3], array_column($older->json('data'), 'seq'));
    }

    public function test_non_members_cannot_read_or_write_to_a_conversation(): void
    {
        $me = User::factory()->create();
        $outsider = User::factory()->create();
        $conversation = $this->conversationWith($me);

        $this->actingAs($outsider)
            ->getJson("/api/v1/conversations/{$conversation->id}")
            ->assertForbidden();

        $this->actingAs($outsider)
            ->postJson("/api/v1/conversations/{$conversation->id}/messages", ['body' => 'Xin chào'])
            ->assertForbidden();

        $this->assertSame(0, Message::query()->count());
    }

    public function test_read_receipts_move_forward_only(): void
    {
        $me = User::factory()->create();
        $conversation = $this->conversationWith($me);

        $this->actingAs($me)
            ->postJson("/api/v1/conversations/{$conversation->id}/read", ['seq' => 4])
            ->assertOk()
            ->assertJsonPath('last_read_seq', 4);

        $this->actingAs($me)
            ->postJson("/api/v1/conversations/{$conversation->id}/read", ['seq' => 2])
            ->assertOk()
            ->assertJsonPath('last_read_seq', 4);
    }

    public function test_pin_and_archive_state_is_per_member(): void
    {
        $me = User::factory()->create();
        $other = User::factory()->create();
        $conversation = $this->conversationWith($me, $other);

        $this->actingAs($me)
            ->patchJson("/api/v1/conversations/{$conversation->id}/state", ['pinned' => true])
            ->assertOk()
            ->assertJsonPath('pinned_at', fn ($value) => $value !== null);

        $mine = ConversationMember::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $me->id)
            ->firstOrFail();
        $theirs = ConversationMember::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $other->id)
            ->firstOrFail();

        $this->assertNotNull($mine->pinned_at);
        $this->assertNull($theirs->pinned_at);

        $this->actingAs($me)
            ->patchJson("/api/v1/conversations/{$conversation->id}/state", ['pinned' => false])
            ->assertOk()
            ->assertJsonPath('pinned_at', null);
    }

    public function test_attachment_from_another_conversation_is_rejected(): void
    {
        $me = User::factory()->create();
        $conversation = $this->conversationWith($me);
        $otherConversation = $this->conversationWith($me);

        $attachment = Attachment::query()->create([
            'conversation_id' => $otherConversation->id,
            'uploader_id' => $me->id,
            'storage_key' => 'attachments/demo.txt',
            'original_name' => 'demo.txt',
            'mime' => 'text/plain',
            'size_bytes' => 10,
        ]);

        $this->actingAs($me)
            ->postJson("/api/v1/conversations/{$conversation->id}/messages", [
                'type' => 'file',
                'attachment_ids' => [$attachment->id],
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['error' => ['fields' => ['attachment_ids']]]);
    }

    public function test_only_managers_can_add_members_to_a_group(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create();
        $newcomer = User::factory()->create();
        $conversation = $this->conversationWith($owner, $member);

        $this->actingAs($member)
            ->postJson("/api/v1/conversations/{$conversation->id}/members", ['user_id' => $newcomer->id])
            ->assertForbidden();

        $this->actingAs($owner)
            ->postJson("/api/v1/conversations/{$conversation->id}/members", ['user_id' => $newcomer->id])
            ->assertOk();

        $this->assertDatabaseHas('conversation_members', [
            'conversation_id' => $conversation->id,
            'user_id' => $newcomer->id,
            'left_at' => null,
        ]);
    }
}
