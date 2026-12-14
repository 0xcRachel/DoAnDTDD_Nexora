<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationResource;
use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $notifications = Notification::query()
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(60)
            ->get();

        return response()->json([
            'data' => NotificationResource::collection($notifications),
            'unread_count' => Notification::query()
                ->where('user_id', $user->id)
                ->whereNull('read_at')
                ->count(),
        ]);
    }

    public function markRead(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'ids' => ['sometimes', 'array'],
            'ids.*' => ['string'],
        ]);

        $query = Notification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at');

        if (! empty($data['ids'])) {
            $query->whereIn('id', $data['ids']);
        }

        $updated = $query->update(['read_at' => now()]);

        return response()->json([
            'updated' => $updated,
            'unread_count' => Notification::query()
                ->where('user_id', $user->id)
                ->whereNull('read_at')
                ->count(),
        ]);
    }
}
