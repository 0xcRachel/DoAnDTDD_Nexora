<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Block;
use App\Models\Friendship;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ContactController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $friendships = Friendship::query()
            ->where(fn ($query) => $query->where('requester_id', $user->id)->orWhere('recipient_id', $user->id))
            ->with(['requester', 'recipient'])
            ->get();

        $friends = $friendships
            ->where('status', 'accepted')
            ->map(fn (Friendship $friendship) => $friendship->requester_id === $user->id
                ? $friendship->recipient
                : $friendship->requester)
            ->filter()
            ->map(fn (User $friend) => (new UserResource($friend))->toArray($request))
            ->values();

        $incoming = $friendships
            ->where('status', 'pending')
            ->where('recipient_id', $user->id)
            ->map(fn (Friendship $friendship) => [
                'id' => $friendship->id,
                'user' => (new UserResource($friendship->requester))->toArray($request),
                'created_at' => $friendship->created_at?->toIso8601String(),
            ])
            ->values();

        $outgoing = $friendships
            ->where('status', 'pending')
            ->where('requester_id', $user->id)
            ->map(fn (Friendship $friendship) => [
                'id' => $friendship->id,
                'user' => (new UserResource($friendship->recipient))->toArray($request),
                'created_at' => $friendship->created_at?->toIso8601String(),
            ])
            ->values();

        $blocked = Block::query()
            ->where('blocker_id', $user->id)
            ->with('blocked')
            ->get()
            ->map(fn (Block $block) => (new UserResource($block->blocked))->toArray($request))
            ->values();

        return response()->json([
            'friends' => $friends,
            'incoming' => $incoming,
            'outgoing' => $outgoing,
            'blocked' => $blocked,
        ]);
    }

    public function search(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'q' => ['required', 'string', 'min:2', 'max:40'],
        ]);

        $term = '%'.str_replace(['%', '_'], ['\%', '\_'], $data['q']).'%';

        $results = User::query()
            ->where('id', '!=', $user->id)
            ->where('status', '!=', 'suspended')
            ->where(fn ($query) => $query
                ->where('username', 'like', $term)
                ->orWhere('display_name', 'like', $term))
            ->orderBy('display_name')
            ->limit(20)
            ->get();

        $blockedIds = Block::query()
            ->where(fn ($query) => $query
                ->where(fn ($inner) => $inner->where('blocker_id', $user->id)->orWhere('blocked_id', $user->id)))
            ->get()
            ->flatMap(fn (Block $block) => [$block->blocker_id, $block->blocked_id])
            ->unique()
            ->all();

        return response()->json([
            'data' => $results
                ->reject(fn (User $candidate) => in_array($candidate->id, $blockedIds, true))
                ->map(fn (User $candidate) => (new UserResource($candidate))->toArray($request))
                ->values(),
        ]);
    }

    public function request(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'username' => ['required', 'string', 'max:32'],
        ]);

        $target = User::query()->where('username', $data['username'])->first();

        if ($target === null || $target->id === $user->id) {
            throw ValidationException::withMessages([
                'username' => 'Không tìm thấy người dùng này.',
            ]);
        }

        abort_if(
            $user->hasBlocked($target) || $target->hasBlocked($user),
            403,
            'Không thể kết bạn với người dùng này.',
        );

        $existing = Friendship::between($user->id, $target->id)->first();

        if ($existing !== null) {
            if ($existing->status === 'accepted') {
                return response()->json(['message' => 'Hai bạn đã là bạn bè.', 'status' => 'accepted']);
            }

            if ($existing->status === 'pending' && $existing->recipient_id === $user->id) {
                $existing->forceFill(['status' => 'accepted'])->save();

                return response()->json(['message' => 'Đã chấp nhận lời mời kết bạn.', 'status' => 'accepted']);
            }

            if ($existing->status === 'pending') {
                return response()->json(['message' => 'Lời mời đã được gửi trước đó.', 'status' => 'pending']);
            }

            $existing->forceFill([
                'status' => 'pending',
                'requester_id' => $user->id,
                'recipient_id' => $target->id,
            ])->save();

            return response()->json(['message' => 'Đã gửi lời mời kết bạn.', 'status' => 'pending']);
        }

        Friendship::query()->create([
            'requester_id' => $user->id,
            'recipient_id' => $target->id,
            'pair_key' => Friendship::pairKey($user->id, $target->id),
            'status' => 'pending',
        ]);

        return response()->json(['message' => 'Đã gửi lời mời kết bạn.', 'status' => 'pending'], 201);
    }

    public function accept(Request $request, Friendship $friendship)
    {
        abort_unless($friendship->recipient_id === $request->user()->id, 403, 'Bạn không thể chấp nhận lời mời này.');
        abort_unless($friendship->status === 'pending', 409, 'Lời mời không còn hiệu lực.');

        $friendship->forceFill(['status' => 'accepted'])->save();

        return response()->json(['message' => 'Đã chấp nhận lời mời kết bạn.']);
    }

    public function decline(Request $request, Friendship $friendship)
    {
        abort_unless(
            $friendship->recipient_id === $request->user()->id || $friendship->requester_id === $request->user()->id,
            403,
            'Bạn không thể huỷ lời mời này.',
        );

        $friendship->forceFill(['status' => 'declined'])->save();

        return response()->json(['message' => 'Đã từ chối lời mời kết bạn.']);
    }

    public function destroy(Request $request, string $userId)
    {
        $user = $request->user();

        $deleted = Friendship::between($user->id, $userId)->delete();

        abort_if($deleted === 0, 404, 'Không tìm thấy quan hệ bạn bè.');

        return response()->json(['message' => 'Đã huỷ kết bạn.']);
    }

    public function block(Request $request, string $userId)
    {
        $user = $request->user();
        abort_if($userId === $user->id, 422, 'Không thể chặn chính mình.');

        $target = User::query()->findOrFail($userId);

        DB::transaction(function () use ($user, $target) {
            Block::query()->firstOrCreate([
                'blocker_id' => $user->id,
                'blocked_id' => $target->id,
            ]);

            Friendship::between($user->id, $target->id)->update(['status' => 'blocked']);
        });

        return response()->json(['message' => 'Đã chặn người dùng.']);
    }

    public function unblock(Request $request, string $userId)
    {
        $user = $request->user();

        Block::query()
            ->where('blocker_id', $user->id)
            ->where('blocked_id', $userId)
            ->delete();

        return response()->json(['message' => 'Đã bỏ chặn người dùng.']);
    }
}
