<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Models\UserSetting;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $username = $request->input('username');
        if (is_string($username)) {
            $request->merge(['username' => strtolower(trim($username))]);
        }

        $data = $request->validate([
            'username' => ['required', 'string', 'min:3', 'max:32', 'regex:/^[a-z0-9_.]+$/', 'unique:users,username'],
            'email' => ['required', 'string', 'email', 'max:190', 'unique:users,email'],
            'display_name' => ['required', 'string', 'min:2', 'max:60'],
            'password' => ['required', 'string', 'min:8', 'max:72', 'confirmed'],
        ], [
            'username.regex' => 'Tên người dùng chỉ được chứa chữ cái không dấu, số, dấu chấm và dấu gạch dưới.',
            'username.min' => 'Tên người dùng phải có ít nhất 3 ký tự.',
            'username.max' => 'Tên người dùng được dài tối đa 32 ký tự.',
            'username.unique' => 'Tên người dùng này đã được sử dụng.',
            'email.unique' => 'Email này đã được sử dụng.',
            'display_name.min' => 'Tên hiển thị phải có ít nhất 2 ký tự.',
            'display_name.max' => 'Tên hiển thị được dài tối đa 60 ký tự.',
            'password.min' => 'Mật khẩu phải có ít nhất 8 ký tự.',
            'password.max' => 'Mật khẩu được dài tối đa 72 ký tự.',
            'password.confirmed' => 'Mật khẩu nhập lại không khớp.',
        ]);

        $user = DB::transaction(function () use ($data) {
            $user = User::query()->create([
                'username' => $data['username'],
                'email' => $data['email'],
                'display_name' => $data['display_name'],
                'password' => $data['password'],
                'status' => 'active',
                'last_seen_at' => now(),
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

            return $user;
        });

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json(['user' => UserResource::self($user->fresh('settings'))], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $ok = Auth::guard('web')->attempt(
            ['email' => $data['email'], 'password' => $data['password']],
            (bool) ($data['remember'] ?? false),
        );

        if (! $ok) {
            throw ValidationException::withMessages([
                'email' => 'Email hoặc mật khẩu không đúng.',
            ]);
        }

        $request->session()->regenerate();

        /** @var User $user */
        $user = Auth::guard('web')->user();

        if ($user->status === 'suspended') {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            abort(403, 'Tài khoản đã bị tạm khoá.');
        }

        $user->forceFill(['last_seen_at' => now()])->save();

        return response()->json(['user' => UserResource::self($user->fresh('settings'))]);
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Đã đăng xuất.']);
    }

    public function me(Request $request)
    {
        $user = $request->user()->load('settings');

        return response()->json([
            'user' => UserResource::self($user, [
                'unread_notifications' => \App\Models\Notification::query()
                    ->where('user_id', $user->id)
                    ->whereNull('read_at')
                    ->count(),
            ]),
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'display_name' => ['sometimes', 'string', 'min:2', 'max:60'],
            'username' => ['sometimes', 'string', 'min:3', 'max:32', 'regex:/^[a-z0-9_.]+$/', 'unique:users,username,'.$user->id],
            'bio' => ['sometimes', 'nullable', 'string', 'max:280'],
            'status' => ['sometimes', 'string', 'in:active,away,busy'],
            'avatar' => ['sometimes', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        if ($request->hasFile('avatar')) {
            if ($user->avatar_path) {
                Storage::disk('public')->delete($user->avatar_path);
            }
            $data['avatar_path'] = $request->file('avatar')->store('avatars', 'public');
        }

        unset($data['avatar']);

        $user->fill($data)->save();

        return response()->json(['user' => UserResource::self($user->fresh('settings'))]);
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'string', 'current_password:web'],
            'password' => ['required', 'string', 'min:8', 'max:72', 'confirmed'],
        ]);

        $user = $request->user();
        $user->forceFill(['password' => Hash::make($data['password'])])->save();

        $request->session()->regenerate();

        return response()->json(['message' => 'Đã cập nhật mật khẩu.']);
    }

    public function sendVerificationEmail(Request $request)
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email đã được xác thực.']);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['message' => 'Đã gửi lại email xác thực.']);
    }

    public function verifyEmail(Request $request, string $id, string $hash)
    {
        $user = User::query()->findOrFail($id);

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            abort(403, 'Liên kết xác thực không hợp lệ.');
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new Verified($user));
        }

        if ($request->acceptsHtml() && ! $request->expectsJson()) {
            return redirect()->away(rtrim(config('nexora.frontend_url'), '/').'/verify-email?verified=1');
        }

        return response()->json(['verified' => true, 'email' => $user->email]);
    }

    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => ['required', 'string', 'email']]);

        Password::sendResetLink($request->only('email'));

        return response()->json([
            'message' => 'Nếu email tồn tại, chúng tôi đã gửi liên kết đặt lại mật khẩu.',
        ]);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string', 'min:8', 'max:72', 'confirmed'],
        ]);

        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill([
                'password' => Hash::make($password),
                'remember_token' => Str::random(60),
            ])->save();

            event(new PasswordReset($user));
        });

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
            ]);
        }

        return response()->json(['message' => 'Đã đặt lại mật khẩu, vui lòng đăng nhập.']);
    }
}
