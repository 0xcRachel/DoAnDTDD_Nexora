<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Api\V1\Concerns\ResolvesMembership;
use App\Http\Controllers\Controller;
use App\Http\Resources\AttachmentResource;
use App\Models\Attachment;
use App\Models\Conversation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttachmentController extends Controller
{
    use ResolvesMembership;

    public function store(Request $request, Conversation $conversation)
    {
        $user = $request->user();
        $this->membership($conversation, $user);

        $maxKb = (int) ceil(config('nexora.max_upload_bytes') / 1024);
        $allowed = implode(',', config('nexora.allowed_upload_mimes'));

        $request->validate([
            'file' => ['required', 'file', 'max:'.$maxKb, 'mimetypes:'.$allowed],
        ]);

        $file = $request->file('file');
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->guessExtension() ?: 'bin');
        $key = 'attachments/'.$conversation->id.'/'.Str::ulid().'.'.$extension;

        $file->storeAs(dirname($key), basename($key), 'local');

        $width = null;
        $height = null;
        $mime = (string) $file->getMimeType();

        if (str_starts_with($mime, 'image/')) {
            $size = @getimagesize(Storage::disk('local')->path($key));
            if (is_array($size)) {
                [$width, $height] = $size;
            }
        }

        $attachment = Attachment::query()->create([
            'uploader_id' => $user->id,
            'conversation_id' => $conversation->id,
            'storage_key' => $key,
            'original_name' => $file->getClientOriginalName(),
            'mime' => $mime,
            'size_bytes' => (int) $file->getSize(),
            'width' => $width,
            'height' => $height,
            'scan_status' => 'clean',
        ]);

        return (new AttachmentResource($attachment))->response()->setStatusCode(201);
    }

    public function show(Request $request, Attachment $attachment)
    {
        $this->membership($attachment->conversation, $request->user());

        abort_unless(Storage::disk('local')->exists($attachment->storage_key), 404, 'Tệp không tồn tại.');

        $inline = str_starts_with((string) $attachment->mime, 'image/')
            || $attachment->mime === 'application/pdf';

        /** @var StreamedResponse $response */
        $response = Storage::disk('local')->response(
            $attachment->storage_key,
            $attachment->original_name,
            ['X-Content-Type-Options' => 'nosniff'],
            $inline ? 'inline' : 'attachment',
        );

        return $response;
    }

    public function destroy(Request $request, Attachment $attachment)
    {
        abort_unless($attachment->uploader_id === $request->user()->id, 403, 'Bạn không thể xoá tệp này.');
        abort_if($attachment->message_id !== null, 409, 'Tệp đã được gửi trong tin nhắn.');

        Storage::disk('local')->delete($attachment->storage_key);
        $attachment->delete();

        return response()->json(['deleted' => true]);
    }
}
