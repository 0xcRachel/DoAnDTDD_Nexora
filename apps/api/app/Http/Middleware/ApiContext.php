<?php

namespace App\Http\Middleware;

use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class ApiContext
{
    public function handle(Request $request, Closure $next): Response
    {
        $requestId = $request->header('X-Request-Id') ?: (string) Str::ulid();
        $request->attributes->set('request_id', $requestId);

        $viewerId = $request->user()?->id;
        MessageResource::$viewerId = $viewerId;
        ConversationResource::$viewerId = $viewerId;

        $response = $next($request);
        $response->headers->set('X-Request-Id', $requestId);

        return $response;
    }
}
