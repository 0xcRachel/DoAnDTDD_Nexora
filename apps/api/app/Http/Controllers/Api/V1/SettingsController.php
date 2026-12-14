<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\UserSetting;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function update(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'theme' => ['sometimes', 'string', 'in:light,dark,system'],
            'locale' => ['sometimes', 'string', 'in:vi,en'],
            'timezone' => ['sometimes', 'string', 'max:64'],
            'presence_visibility' => ['sometimes', 'string', 'in:everyone,friends,nobody'],
            'read_receipts' => ['sometimes', 'boolean'],
            'notification_preferences' => ['sometimes', 'array'],
            'notification_preferences.desktop' => ['sometimes', 'boolean'],
            'notification_preferences.sound' => ['sometimes', 'boolean'],
            'notification_preferences.mentions_only' => ['sometimes', 'boolean'],
        ]);

        $settings = UserSetting::query()->firstOrCreate(
            ['user_id' => $user->id],
            [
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
            ],
        );

        if (isset($data['notification_preferences'])) {
            $data['notification_preferences'] = array_merge(
                $settings->notification_preferences ?? [],
                $data['notification_preferences'],
            );
        }

        $settings->fill($data)->save();

        return response()->json(['settings' => $settings->fresh()]);
    }
}
