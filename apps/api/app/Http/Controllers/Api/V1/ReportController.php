<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Report;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public const REASONS = ['spam', 'harassment', 'hate', 'violence', 'nudity', 'scam', 'other'];

    public function store(Request $request)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'in:'.implode(',', self::REASONS)],
            'details' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'target_user_id' => ['sometimes', 'nullable', 'string', 'exists:users,id'],
            'message_id' => ['sometimes', 'nullable', 'string', 'exists:messages,id'],
        ]);

        abort_if(
            empty($data['target_user_id']) && empty($data['message_id']),
            422,
            'Cần chọn người dùng hoặc tin nhắn để báo cáo.',
        );

        $report = Report::query()->create([
            'reporter_id' => $request->user()->id,
            'target_user_id' => $data['target_user_id'] ?? null,
            'message_id' => $data['message_id'] ?? null,
            'reason' => $data['reason'],
            'details' => $data['details'] ?? null,
            'status' => 'open',
        ]);

        AuditLog::query()->create([
            'actor_id' => $request->user()->id,
            'action' => 'report.created',
            'target_type' => 'report',
            'target_id' => $report->id,
            'metadata' => ['reason' => $report->reason],
        ]);

        return response()->json([
            'message' => 'Đã gửi báo cáo, chúng tôi sẽ xem xét trong thời gian sớm nhất.',
            'report_id' => $report->id,
        ], 201);
    }
}
