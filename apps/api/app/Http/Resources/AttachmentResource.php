<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class AttachmentResource extends JsonResource
{
    public static $wrap = null;

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'original_name' => $this->original_name,
            'mime' => $this->mime,
            'size_bytes' => (int) $this->size_bytes,
            'width' => $this->width,
            'height' => $this->height,
            'is_image' => str_starts_with((string) $this->mime, 'image/'),
            'scan_status' => $this->scan_status,
            'url' => route('api.attachments.download', ['attachment' => $this->id], false),
            'preview_url' => $this->isImage() ? route('api.attachments.download', ['attachment' => $this->id], false) : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
