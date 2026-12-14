<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Report;
use Illuminate\Http\Request;

class AdminReportController extends Controller
{
    public function index(Request $request)
    {
        $this->authorizeModerator($request);

        $data = $request->validate([
            'status' => ['sometimes', 'string', 'in:open,resolved,dismissed'],
        ]);

        $reports = Report::query()
            ->when($data['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->with(['reporter', 'target', 'message.sender'])
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return response()->json([
            'data' => $reports->map(fn (Report $report) => [
                'id' => $report->id,
                'reason' => $report->reason,
                'details' => $report->details,
                'status' => $report->status,
                'created_at' => $report->created_at?->toIso8601String(),
                'resolved_at' => $report->resolved_at?->toIso8601String(),
                'reporter' => $report->reporter ? [
                    'id' => $report->reporter->id,
                    'username' => $report->reporter->username,
                    'display_name' => $report->reporter->display_name,
                ] : null,
                'target' => $report->target ? [
                    'id' => $report->target->id,
                    'username' => $report->target->username,
                    'display_name' => $report->target->display_name,
                ] : null,
                'message' => $report->message ? [
                    'id' => $report->message->id,
                    'body' => $report->message->body,
                    'sender_id' => $report->message->sender_id,
                    'conversation_id' => $report->message->conversation_id,
                ] : null,
            ])->values(),
        ]);
    }

    public function update(Request $request, Report $report)
    {
        $this->authorizeModerator($request);

        $data = $request->validate([
            'status' => ['required', 'string', 'in:open,resolved,dismissed'],
        ]);

        $report->forceFill([
            'status' => $data['status'],
            'resolved_by' => $data['status'] === 'open' ? null : $request->user()->id,
            'resolved_at' => $data['status'] === 'open' ? null : now(),
        ])->save();

        AuditLog::query()->create([
            'actor_id' => $request->user()->id,
            'action' => 'report.'.$data['status'],
            'target_type' => 'report',
            'target_id' => $report->id,
            'metadata' => $report->only(['reason', 'target_user_id', 'message_id']),
        ]);

        return response()->json(['message' => 'Đã cập nhật báo cáo.', 'status' => $report->status]);
    }

    private function authorizeModerator(Request $request): void
    {
        abort_unless((bool) $request->user()->is_moderator, 403, 'Chỉ kiểm duyệt viên mới truy cập được.');
    }
}
