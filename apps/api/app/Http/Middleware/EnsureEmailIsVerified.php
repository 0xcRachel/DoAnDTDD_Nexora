<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\MustVerifyEmail as MustVerifyEmailContract;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureEmailIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! config('nexora.require_email_verification')) {
            return $next($request);
        }

        if ($user === null || ($user instanceof MustVerifyEmailContract && ! $user->hasVerifiedEmail())) {
            return response()->json([
                'error' => [
                    'code' => 'email_unverified',
                    'message' => 'Vui lòng xác thực email trước khi tiếp tục.',
                    'fields' => (object) [],
                    'request_id' => $request->attributes->get('request_id'),
                ],
            ], 403);
        }

        return $next($request);
    }
}
