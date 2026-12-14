<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_settings_and_signs_the_user_in(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'username' => '  Hoang.Anh  ',
            'email' => 'hoang.anh@nexora.test',
            'display_name' => 'Hoàng Anh',
            'password' => 'mat-khau-2026',
            'password_confirmation' => 'mat-khau-2026',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.username', 'hoang.anh')
            ->assertJsonPath('user.settings.locale', 'vi');

        $this->assertAuthenticated('web');
        $this->assertDatabaseHas('users', ['email' => 'hoang.anh@nexora.test']);
        $this->assertDatabaseHas('user_settings', ['theme' => 'system', 'locale' => 'vi']);
    }

    public function test_registration_rejects_a_taken_username(): void
    {
        User::factory()->create(['username' => 'mai.anh']);

        $this->postJson('/api/v1/auth/register', [
            'username' => 'Mai.Anh',
            'email' => 'khac@nexora.test',
            'display_name' => 'Người Khác',
            'password' => 'mat-khau-2026',
            'password_confirmation' => 'mat-khau-2026',
        ])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'validation_failed')
            ->assertJsonStructure(['error' => ['fields' => ['username']]]);
    }

    public function test_login_rejects_a_wrong_password(): void
    {
        $user = User::factory()->create(['email' => 'mai.anh@nexora.test']);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'sai-mat-khau',
        ])
            ->assertStatus(422)
            ->assertJsonStructure(['error' => ['fields' => ['email']]]);

        $this->assertGuest('web');
    }

    public function test_login_accepts_valid_credentials_and_me_returns_the_profile(): void
    {
        $user = User::factory()->create([
            'email' => 'mai.anh@nexora.test',
            'display_name' => 'Mai Anh',
        ]);

        UserSetting::query()->create([
            'user_id' => $user->id,
            'theme' => 'system',
            'locale' => 'vi',
            'timezone' => 'Asia/Ho_Chi_Minh',
            'presence_visibility' => 'friends',
            'read_receipts' => true,
            'notification_preferences' => ['desktop' => true, 'sound' => true, 'mentions_only' => false],
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->assertJsonPath('user.display_name', 'Mai Anh');

        $this->assertAuthenticatedAs($user, 'web');

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.unread_notifications', 0);
    }

    public function test_guest_cannot_read_private_endpoints(): void
    {
        $this->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('error.code', 'unauthenticated');

        $this->getJson('/api/v1/conversations')->assertUnauthorized();
    }

    public function test_logout_clears_the_session(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->assertGuest('web');
    }

    public function test_profile_update_keeps_the_username_unique_and_lowercase(): void
    {
        $user = User::factory()->create(['username' => 'hoang.anh']);

        $this->actingAs($user)
            ->postJson('/api/v1/auth/profile', [
                'display_name' => 'Hoàng Anh Mới',
                'username' => 'hoang.anh.moi',
            ])
            ->assertOk()
            ->assertJsonPath('user.username', 'hoang.anh.moi')
            ->assertJsonPath('user.display_name', 'Hoàng Anh Mới');

        $this->actingAs($user)
            ->postJson('/api/v1/auth/profile', ['username' => 'Sai-Dinh-Dang'])
            ->assertStatus(422)
            ->assertJsonStructure(['error' => ['fields' => ['username']]]);
    }

    public function test_password_change_requires_the_current_password(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/v1/auth/password', [
                'current_password' => 'sai-mat-khau',
                'password' => 'mat-khau-moi-2026',
                'password_confirmation' => 'mat-khau-moi-2026',
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['error' => ['fields' => ['current_password']]]);

        $this->actingAs($user)
            ->postJson('/api/v1/auth/password', [
                'current_password' => 'password',
                'password' => 'mat-khau-moi-2026',
                'password_confirmation' => 'mat-khau-moi-2026',
            ])
            ->assertOk();
    }
}
