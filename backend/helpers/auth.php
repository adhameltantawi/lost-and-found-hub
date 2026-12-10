<?php
/**
 * Session Authentication Helpers
 * Manages PHP sessions safely with HttpOnly cookies.
 */

declare(strict_types=1);

function startSecureSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();
}

/**
 * Returns the currently logged-in user array (without password_hash) or null.
 */
function getCurrentUser(): ?array
{
    startSecureSession();

    if (empty($_SESSION['user_id'])) {
        return null;
    }

    return [
        'id'        => (int) $_SESSION['user_id'],
        'full_name' => (string) ($_SESSION['user_name'] ?? ''),
        'email'     => (string) ($_SESSION['user_email'] ?? ''),
        'phone'     => (string) ($_SESSION['user_phone'] ?? ''),
    ];
}

/**
 * Stores authenticated user details in the active PHP session.
 */
function setCurrentUser(array $user): void
{
    startSecureSession();
    session_regenerate_id(true);

    $_SESSION['user_id']    = (int) $user['id'];
    $_SESSION['user_name']  = (string) $user['full_name'];
    $_SESSION['user_email'] = (string) $user['email'];
    $_SESSION['user_phone'] = (string) $user['phone'];
}

/**
 * Destroys the active PHP session cleanly on logout.
 */
function clearCurrentUser(): void
{
    startSecureSession();
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'],
            $params['secure'],
            $params['httponly']
        );
    }

    session_destroy();
}

/**
 * Guards protected API routes — returns HTTP 401 if not logged in.
 */
function requireAuth(): array
{
    $user = getCurrentUser();
    if ($user === null) {
        jsonError('يرجى تسجيل الدخول أولاً لتنفيذ هذا الإجراء.', 401);
    }
    return $user;
}
