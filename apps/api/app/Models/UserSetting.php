<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserSetting extends Model
{
    protected $primaryKey = 'user_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'user_id',
        'theme',
        'locale',
        'timezone',
        'presence_visibility',
        'read_receipts',
        'notification_preferences',
    ];

    protected function casts(): array
    {
        return [
            'read_receipts' => 'boolean',
            'notification_preferences' => 'array',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
