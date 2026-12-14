<?php

namespace App\Http\Controllers\Api\V1\Concerns;

use App\Models\Conversation;
use App\Models\ConversationMember;
use App\Models\User;

trait ResolvesMembership
{
    protected function membership(Conversation $conversation, User $user): ConversationMember
    {
        $member = ConversationMember::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->first();

        abort_if($member === null, 403, 'Bạn không thuộc hội thoại này.');

        return $member;
    }

    protected function requireManager(Conversation $conversation, User $user): ConversationMember
    {
        $member = $this->membership($conversation, $user);

        abort_unless(
            in_array($member->role, ['owner', 'admin'], true)
                || $conversation->owner_id === $user->id
                || $user->is_moderator,
            403,
            'Chỉ quản trị viên mới thực hiện được thao tác này.',
        );

        return $member;
    }

    protected function requireGroup(Conversation $conversation): void
    {
        abort_if($conversation->type !== 'group', 422, 'Thao tác này chỉ áp dụng cho nhóm.');
    }
}
