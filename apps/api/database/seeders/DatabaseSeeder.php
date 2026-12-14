<?php

namespace Database\Seeders;

use App\Models\Attachment;
use App\Models\Bookmark;
use App\Models\Conversation;
use App\Models\ConversationMember;
use App\Models\Friendship;
use App\Models\Message;
use App\Models\PinnedMessage;
use App\Models\Reaction;
use App\Models\User;
use App\Models\UserSetting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Demo workspace: six people, three groups and two direct threads so the
     * inbox, unread badges, pins and search all have something to show.
     */
    public function run(): void
    {
        $people = [
            ['quan.tri', 'quan.tri@nexora.test', 'Quản Trị', true, 'Giữ nhịp cộng đồng NEXORA.'],
            ['mai.anh', 'mai.anh@nexora.test', 'Mai Anh', false, 'Thiết kế giao diện, thích cà phê sữa đá.'],
            ['bao.long', 'bao.long@nexora.test', 'Bảo Long', false, 'Backend, Laravel và những buổi tối dài.'],
            ['thao.vy', 'thao.vy@nexora.test', 'Thảo Vy', false, 'Viết nội dung, đọc sách, chụp ảnh phim.'],
            ['minh.khang', 'minh.khang@nexora.test', 'Minh Khang', false, 'Frontend, thích chi tiết nhỏ và chuyển động mượt.'],
            ['linh.dan', 'linh.dan@nexora.test', 'Linh Đan', false, 'Nghiên cứu người dùng, hỏi rất nhiều câu hỏi.'],
        ];

        $users = [];

        foreach ($people as [$username, $email, $displayName, $isModerator, $bio]) {
            $user = User::query()->create([
                'username' => $username,
                'email' => $email,
                'display_name' => $displayName,
                'bio' => $bio,
                'status' => 'active',
                'is_moderator' => $isModerator,
                'email_verified_at' => now(),
                'password' => Hash::make('password'),
                'last_seen_at' => now()->subMinutes(random_int(0, 40)),
            ]);

            UserSetting::query()->create([
                'user_id' => $user->id,
                'theme' => 'system',
                'locale' => 'vi',
                'timezone' => 'Asia/Ho_Chi_Minh',
                'presence_visibility' => 'friends',
                'read_receipts' => true,
                'notification_preferences' => [
                    'desktop' => true,
                    'sound' => true,
                    'mentions_only' => false,
                ],
            ]);

            $users[$username] = $user;
        }

        $this->friendship($users['mai.anh'], $users['bao.long'], 'accepted');
        $this->friendship($users['mai.anh'], $users['thao.vy'], 'accepted');
        $this->friendship($users['bao.long'], $users['minh.khang'], 'accepted');
        $this->friendship($users['thao.vy'], $users['linh.dan'], 'accepted');
        $this->friendship($users['linh.dan'], $users['mai.anh'], 'pending');

        $project = $this->group('Nhóm Đồ án CNTT', $users['mai.anh'], [
            $users['bao.long'],
            $users['minh.khang'],
            $users['linh.dan'],
        ]);

        $bookClub = $this->group('Coffee & Sách', $users['thao.vy'], [
            $users['mai.anh'],
            $users['linh.dan'],
        ]);

        $studio = $this->group('NEXORA Studio', $users['quan.tri'], [
            $users['mai.anh'],
            $users['bao.long'],
            $users['thao.vy'],
            $users['minh.khang'],
            $users['linh.dan'],
        ]);

        $dmMaiLong = $this->direct($users['mai.anh'], $users['bao.long']);
        $dmMaiVy = $this->direct($users['mai.anh'], $users['thao.vy']);

        $this->thread($project, [
            [$users['mai.anh'], 'Cả nhà ơi, mình chốt xong luồng đăng nhập chưa nhỉ?', 180],
            [$users['bao.long'], 'Xong rồi nhé. Sanctum cookie + CSRF, không dùng token trong localStorage.', 174],
            [$users['minh.khang'], 'Mình vừa nối xong form đăng ký, lỗi hiển thị theo field đã ổn.', 171],
            [$users['linh.dan'], 'Mai mình test lại luồng quên mật khẩu rồi gửi checklist nhé.', 166],
            [$users['mai.anh'], 'Nhớ kiểm tra trạng thái rỗng và lỗi mạng nữa nha @linh.dan', 160],
            [$users['bao.long'], 'Mình đang tối ưu phần gửi tin: khoá hội thoại, cấp seq, ghi outbox trong một transaction.', 42],
            [$users['minh.khang'], 'Nghe ổn đó. Giao diện chat mình làm optimistic, thấy tin hiện ngay rồi đối chiếu seq.', 36],
            [$users['mai.anh'], 'Tuyệt. Tối nay mình ráp bản demo để cả nhóm xem thử.', 12],
        ], $users['mai.anh']);

        $this->thread($bookClub, [
            [$users['thao.vy'], 'Cuối tuần này đọc gì đây mọi người?', 320],
            [$users['linh.dan'], 'Mình đề xuất "Những người thích đùa". Mỏng, đọc một buổi là xong.', 315],
            [$users['mai.anh'], 'Chốt luôn. Quán cũ, 9 giờ sáng thứ Bảy nhé.', 300],
            [$users['thao.vy'], 'Mình đặt bàn rồi. Ai tới trễ thì mất lượt chọn sách kế tiếp 😄', 295],
            [$users['linh.dan'], 'Deal. Mình mang máy ảnh chụp vài tấm.', 120],
        ], $users['linh.dan']);

        $this->thread($studio, [
            [$users['quan.tri'], 'Chào mọi người, đây là nhóm làm việc chung của studio.', 900],
            [$users['mai.anh'], 'Mình đã dựng xong token màu và thang chữ theo hướng Editorial Social.', 890],
            [$users['minh.khang'], 'Đã áp vào shell ứng dụng: rail dọc, danh sách hội thoại, khung chat ba cột.', 870],
            [$users['bao.long'], 'API trả conversation kèm unread_count và dm_partner, nên inbox render được ngay.', 850],
            [$users['thao.vy'], 'Mình viết copy cho các trạng thái rỗng rồi, ngắn và đúng giọng.', 700],
            [$users['quan.tri'], 'Nhớ đánh dấu tính năng chưa xong bằng feature flag, đừng để nút chết.', 690],
            [$users['mai.anh'], 'Rõ. Mọi nút đều có hành vi hoặc bị ẩn theo cờ.', 640],
            [$users['linh.dan'], 'Mình sẽ rà lại toàn bộ luồng trước buổi demo tối nay.', 30],
        ], $users['quan.tri']);

        $this->thread($dmMaiLong, [
            [$users['bao.long'], 'Cậu rảnh không? Mình muốn nhờ xem lại phần realtime.', 240],
            [$users['mai.anh'], 'Rảnh, gửi mình đoạn đang vướng đi.', 236],
            [$users['bao.long'], 'Reverb chạy cổng 8080, client nối thẳng ws, còn auth thì đi qua proxy.', 231],
            [$users['mai.anh'], 'Vậy là ổn rồi, chỉ cần kiểm tra lại origin cho phép * khi chạy local.', 225],
            [$users['bao.long'], 'Cảm ơn nhé. Tối gặp ở buổi demo.', 60],
        ], $users['mai.anh']);

        $this->thread($dmMaiVy, [
            [$users['thao.vy'], 'Ảnh bìa nhóm sách mình gửi cậu rồi đó.', 480],
            [$users['mai.anh'], 'Mình thấy rồi, màu ấm đúng tinh thần. Dùng luôn nhé.', 474],
            [$users['thao.vy'], 'Ok, vậy mình cập nhật mô tả nhóm.', 470],
        ], $users['mai.anh']);

        $this->extras($project, $users);
    }

    private function friendship(User $a, User $b, string $status): void
    {
        Friendship::query()->create([
            'requester_id' => $a->id,
            'recipient_id' => $b->id,
            'status' => $status,
        ]);
    }

    /**
     * @param  array<int, User>  $members
     */
    private function group(string $title, User $owner, array $members): Conversation
    {
        $conversation = Conversation::query()->forceCreate([
            'type' => 'group',
            'title' => $title,
            'owner_id' => $owner->id,
            'next_seq' => 1,
            'created_at' => now()->subDays(9),
            'updated_at' => now()->subDays(9),
        ]);

        ConversationMember::query()->create([
            'conversation_id' => $conversation->id,
            'user_id' => $owner->id,
            'role' => 'owner',
            'joined_at' => now()->subDays(9),
        ]);

        foreach ($members as $member) {
            ConversationMember::query()->create([
                'conversation_id' => $conversation->id,
                'user_id' => $member->id,
                'role' => 'member',
                'joined_at' => now()->subDays(8),
            ]);
        }

        return $conversation;
    }

    private function direct(User $a, User $b): Conversation
    {
        $conversation = Conversation::query()->forceCreate([
            'type' => 'dm',
            'dm_pair_key' => Conversation::dmPairKey($a->id, $b->id),
            'next_seq' => 1,
            'created_at' => now()->subDays(6),
            'updated_at' => now()->subDays(6),
        ]);

        foreach ([$a, $b] as $member) {
            ConversationMember::query()->create([
                'conversation_id' => $conversation->id,
                'user_id' => $member->id,
                'role' => 'member',
                'joined_at' => now()->subDays(6),
            ]);
        }

        return $conversation;
    }

    /**
     * @param  array<int, array{0: User, 1: string, 2: int}>  $lines
     */
    private function thread(Conversation $conversation, array $lines, User $reader): void
    {
        $seq = 1;

        foreach ($lines as [$sender, $body, $minutesAgo]) {
            $at = now()->subMinutes($minutesAgo);

            Message::query()->forceCreate([
                'conversation_id' => $conversation->id,
                'sender_id' => $sender->id,
                'seq' => $seq,
                'type' => 'text',
                'body' => $body,
                'created_at' => $at,
                'updated_at' => $at,
            ]);

            $seq++;
        }

        $conversation->forceFill([
            'next_seq' => $seq,
            'updated_at' => now()->subMinutes($lines[count($lines) - 1][2]),
        ])->save();

        ConversationMember::query()
            ->where('conversation_id', $conversation->id)
            ->where('user_id', $reader->id)
            ->update(['last_read_seq' => $seq - 1]);
    }

    /**
     * Pins, reactions and saved items so those surfaces are not empty.
     */
    private function extras(Conversation $conversation, array $users): void
    {
        $messages = Message::query()
            ->where('conversation_id', $conversation->id)
            ->orderBy('seq')
            ->get();

        if ($messages->isEmpty()) {
            return;
        }

        $pinned = $messages->firstWhere('seq', 2) ?? $messages->first();

        PinnedMessage::query()->create([
            'conversation_id' => $conversation->id,
            'message_id' => $pinned->id,
            'pinned_by' => $users['mai.anh']->id,
        ]);

        $latest = $messages->last();

        Reaction::query()->create([
            'message_id' => $latest->id,
            'user_id' => $users['bao.long']->id,
            'emoji' => '❤️',
        ]);

        Reaction::query()->create([
            'message_id' => $latest->id,
            'user_id' => $users['minh.khang']->id,
            'emoji' => '🔥',
        ]);

        Bookmark::query()->create([
            'user_id' => $users['mai.anh']->id,
            'message_id' => $pinned->id,
        ]);
    }
}
