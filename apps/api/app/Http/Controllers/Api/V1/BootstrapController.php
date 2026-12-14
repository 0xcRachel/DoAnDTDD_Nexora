<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Notification;
use Illuminate\Http\Request;

class BootstrapController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user()?->load('settings');

        return response()->json([
            'app' => [
                'name' => config('app.name'),
                'locale' => app()->getLocale(),
                'max_upload_bytes' => (int) config('nexora.max_upload_bytes'),
            ],
            'features' => (object) array_merge(config('nexora.features'), [
                'require_email_verification' => (bool) config('nexora.require_email_verification'),
            ]),
            'realtime' => [
                'key' => (string) config('broadcasting.connections.reverb.key'),
                'host' => (string) config('broadcasting.connections.reverb.options.host'),
                'port' => (int) config('broadcasting.connections.reverb.options.port'),
                'scheme' => (string) config('broadcasting.connections.reverb.options.scheme'),
                'auth_endpoint' => '/broadcasting/auth',
            ],
            'user' => $user ? UserResource::self($user, [
                'unread_notifications' => Notification::query()
                    ->where('user_id', $user->id)
                    ->whereNull('read_at')
                    ->count(),
            ]) : null,
        ]);
    }
}
