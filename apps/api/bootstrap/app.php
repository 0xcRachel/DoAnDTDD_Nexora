<?php

use App\Http\Middleware\ApiContext;
use App\Http\Middleware\EnsureEmailIsVerified;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        // Channel authorization is called by pusher-js, which cannot attach the
        // XSRF header; the Sanctum session cookie plus SameSite=Lax protects it.
        $middleware->validateCsrfTokens(except: ['broadcasting/auth']);

        $middleware->api(append: [ApiContext::class]);

        $middleware->alias([
            'verified.api' => EnsureEmailIsVerified::class,
        ]);

        $middleware->throttleApi('120,1');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $render = function (Request $request, int $status, string $code, string $message, array $fields = []) {
            return response()->json([
                'error' => [
                    'code' => $code,
                    'message' => $message,
                    'fields' => (object) $fields,
                    'request_id' => $request->attributes->get('request_id'),
                ],
            ], $status);
        };

        $exceptions->render(function (ValidationException $e, Request $request) use ($render) {
            return $render($request, 422, 'validation_failed', 'Dữ liệu chưa hợp lệ.', $e->errors());
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) use ($render) {
            return $render($request, 401, 'unauthenticated', 'Bạn cần đăng nhập để tiếp tục.');
        });

        $exceptions->render(function (AuthorizationException $e, Request $request) use ($render) {
            return $render($request, 403, 'forbidden', 'Bạn không có quyền thực hiện thao tác này.');
        });

        $exceptions->render(function (NotFoundHttpException $e, Request $request) use ($render) {
            return $render($request, 404, 'not_found', 'Không tìm thấy tài nguyên.');
        });

        $exceptions->render(function (ModelNotFoundException $e, Request $request) use ($render) {
            return $render($request, 404, 'not_found', 'Không tìm thấy tài nguyên.');
        });

        $exceptions->render(function (Throwable $e, Request $request) use ($render) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            if ($e instanceof HttpExceptionInterface) {
                $status = $e->getStatusCode();
                $map = [
                    401 => ['unauthenticated', 'Bạn cần đăng nhập để tiếp tục.'],
                    403 => ['forbidden', 'Bạn không có quyền thực hiện thao tác này.'],
                    404 => ['not_found', 'Không tìm thấy tài nguyên.'],
                    409 => ['conflict', 'Dữ liệu đã thay đổi, vui lòng thử lại.'],
                    429 => ['throttled', 'Bạn thao tác quá nhanh, vui lòng thử lại sau.'],
                ];

                [$code, $message] = $map[$status] ?? ['http_error', $e->getMessage() ?: 'Yêu cầu không hợp lệ.'];

                return $render($request, $status, $code, $message);
            }

            report($e);

            return $render(
                $request,
                500,
                'server_error',
                config('app.debug') ? Str::limit($e->getMessage(), 300) : 'Đã có lỗi xảy ra, vui lòng thử lại.',
            );
        });
    })->create();
