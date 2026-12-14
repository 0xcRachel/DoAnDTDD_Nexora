<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Feature flags
    |--------------------------------------------------------------------------
    |
    | Anything still under construction stays off so the UI can hide it
    | instead of shipping dead buttons.
    |
    */

    'features' => [
        'groups' => true,
        'reactions' => true,
        'attachments' => true,
        'bookmarks' => true,
        'search' => true,
        'notifications' => true,
        'reports' => true,
        'polls' => false,
        'calls' => false,
        'community' => false,
        'voice_notes' => false,
        'push' => false,
        'scheduled_messages' => false,
    ],

    // Local demos run without a mail server; flip to true for production parity.
    'require_email_verification' => (bool) env('NEXORA_REQUIRE_VERIFICATION', false),

    'frontend_url' => env('NEXORA_FRONTEND_URL', 'http://localhost:5173'),

    'max_upload_bytes' => ((int) env('NEXORA_MAX_UPLOAD_MB', 15)) * 1024 * 1024,

    'allowed_upload_mimes' => [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'application/pdf',
        'text/plain',
        'text/csv',
        'application/zip',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],

];
