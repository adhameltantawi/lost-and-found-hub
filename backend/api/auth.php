<?php
/**
 * Authentication API Endpoint
 *
 * Routes:
 *   GET  /backend/api/auth.php?action=me
 *   POST /backend/api/auth.php?action=register
 *   POST /backend/api/auth.php?action=login
 *   POST /backend/api/auth.php?action=logout
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/response.php';
require_once dirname(__DIR__) . '/helpers/auth.php';
require_once dirname(__DIR__) . '/models/User.php';
require_once dirname(__DIR__) . '/controllers/AuthController.php';

try {
    $pdo    = getDatabase();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';

    if ($method === 'GET' && ($action === 'me' || $action === '')) {
        AuthController::me();
    }

    if ($method === 'POST') {
        switch ($action) {
            case 'register':
                AuthController::register($pdo);
                break;
            case 'login':
                AuthController::login($pdo);
                break;
            case 'logout':
                AuthController::logout();
                break;
            default:
                jsonError('إجراء المصادقة غير معروف.', 404);
        }
    }

    jsonError('طريقة الطلب غير مسموح بها.', 405);
} catch (Throwable $e) {
    jsonError('خطأ في السيرفر: ' . $e->getMessage(), 500);
}
