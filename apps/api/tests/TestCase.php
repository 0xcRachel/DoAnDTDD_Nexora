<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // The SPA always talks to the API through the Vite proxy, so the browser
        // sends an Origin header. Sanctum needs it to treat the request as
        // stateful and start the session.
        $this->withHeader('Origin', (string) config('nexora.frontend_url'));
    }
}
