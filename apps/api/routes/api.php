<?php

use App\Http\Controllers\Api\V1\AdminReportController;
use App\Http\Controllers\Api\V1\AttachmentController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BootstrapController;
use App\Http\Controllers\Api\V1\ContactController;
use App\Http\Controllers\Api\V1\ConversationController;
use App\Http\Controllers\Api\V1\MessageController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\SavedController;
use App\Http\Controllers\Api\V1\SearchController;
use App\Http\Controllers\Api\V1\SettingsController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.')->group(function () {
    Route::get('bootstrap', BootstrapController::class)->name('bootstrap');

    Route::prefix('auth')->name('auth.')->group(function () {
        Route::post('register', [AuthController::class, 'register'])->middleware('throttle:6,1,auth-register:');
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1,auth-login:');
        Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:6,1,auth-forgot:');
        Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:6,1,auth-reset:');
        Route::get('email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
            ->middleware(['signed', 'throttle:6,1,auth-verify:'])
            ->name('verification.verify');
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('auth/me', [AuthController::class, 'me'])->name('auth.me');
        Route::post('auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::post('auth/profile', [AuthController::class, 'updateProfile'])->name('auth.profile');
        Route::post('auth/password', [AuthController::class, 'changePassword'])->name('auth.password');
        Route::post('auth/email/verification-notification', [AuthController::class, 'sendVerificationEmail'])
            ->middleware('throttle:3,1,auth-resend:')
            ->name('auth.verification.send');

        // Everything below needs a verified email when NEXORA_REQUIRE_VERIFICATION
        // is on. The middleware is a no-op otherwise, so local demos stay frictionless.
        Route::middleware('verified.api')->group(function () {
            Route::patch('settings', [SettingsController::class, 'update'])->name('settings.update');

            Route::get('conversations', [ConversationController::class, 'index'])->name('conversations.index');
            Route::post('conversations', [ConversationController::class, 'store'])->name('conversations.store');
            Route::post('conversations/dm', [ConversationController::class, 'createDm'])->name('conversations.dm');

            Route::get('conversations/{conversation}', [ConversationController::class, 'show'])->name('conversations.show');
            Route::patch('conversations/{conversation}', [ConversationController::class, 'update'])->name('conversations.update');
            Route::delete('conversations/{conversation}', [ConversationController::class, 'destroy'])->name('conversations.destroy');

            Route::get('conversations/{conversation}/messages', [ConversationController::class, 'messages'])->name('conversations.messages');
            Route::post('conversations/{conversation}/messages', [ConversationController::class, 'send'])
                ->middleware('throttle:60,1,messages-send:')
                ->name('conversations.messages.send');
            Route::post('conversations/{conversation}/read', [ConversationController::class, 'read'])->name('conversations.read');
            Route::post('conversations/{conversation}/typing', [ConversationController::class, 'typing'])
                ->middleware('throttle:120,1,typing:')
                ->name('conversations.typing');
            Route::post('conversations/{conversation}/members', [ConversationController::class, 'addMember'])->name('conversations.members.add');
            Route::delete('conversations/{conversation}/members/{user}', [ConversationController::class, 'removeMember'])->name('conversations.members.remove');
            Route::patch('conversations/{conversation}/state', [ConversationController::class, 'updateState'])->name('conversations.state');
            Route::get('conversations/{conversation}/pinned', [MessageController::class, 'pinned'])->name('conversations.pinned');
            Route::post('conversations/{conversation}/attachments', [AttachmentController::class, 'store'])
                ->middleware('throttle:30,1,attachment-upload:')
                ->name('conversations.attachments.store');

            Route::patch('messages/{message}', [MessageController::class, 'update'])->name('messages.update');
            Route::delete('messages/{message}', [MessageController::class, 'destroy'])->name('messages.destroy');
            Route::post('messages/{message}/reactions', [MessageController::class, 'react'])->name('messages.reactions.toggle');
            Route::post('messages/{message}/bookmark', [MessageController::class, 'bookmark'])->name('messages.bookmark.toggle');
            Route::post('messages/{message}/pin', [MessageController::class, 'pin'])->name('messages.pin.toggle');

            Route::get('attachments/{attachment}', [AttachmentController::class, 'show'])->name('attachments.download');
            Route::delete('attachments/{attachment}', [AttachmentController::class, 'destroy'])->name('attachments.destroy');

            Route::get('contacts', [ContactController::class, 'index'])->name('contacts.index');
            Route::get('contacts/search', [ContactController::class, 'search'])->name('contacts.search');
            Route::post('contacts/requests', [ContactController::class, 'request'])
                ->middleware('throttle:20,1,contact-request:')
                ->name('contacts.request');
            Route::post('contacts/requests/{friendship}/accept', [ContactController::class, 'accept'])->name('contacts.accept');
            Route::post('contacts/requests/{friendship}/decline', [ContactController::class, 'decline'])->name('contacts.decline');
            Route::delete('contacts/{user}', [ContactController::class, 'destroy'])->name('contacts.destroy');
            Route::post('users/{user}/block', [ContactController::class, 'block'])->name('users.block');
            Route::delete('users/{user}/block', [ContactController::class, 'unblock'])->name('users.unblock');

            Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
            Route::post('notifications/read', [NotificationController::class, 'markRead'])->name('notifications.read');

            Route::get('saved', [SavedController::class, 'index'])->name('saved.index');

            Route::get('search/messages', [SearchController::class, 'messages'])->name('search.messages');

            Route::post('reports', [ReportController::class, 'store'])->middleware('throttle:10,1,report-create:')->name('reports.store');
            Route::get('admin/reports', [AdminReportController::class, 'index'])->name('admin.reports.index');
            Route::patch('admin/reports/{report}', [AdminReportController::class, 'update'])->name('admin.reports.update');
        });
    });
});
