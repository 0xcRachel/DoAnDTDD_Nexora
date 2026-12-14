<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_settings', function (Blueprint $table) {
            $table->foreignUlid('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->string('theme', 16)->default('system');
            $table->string('locale', 8)->default('vi');
            $table->string('timezone', 64)->default('Asia/Ho_Chi_Minh');
            $table->string('presence_visibility', 16)->default('friends');
            $table->boolean('read_receipts')->default(true);
            $table->json('notification_preferences')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_settings');
    }
};
