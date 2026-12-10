<?php
/**
 * Claims API Endpoint
 *
 * Routes:
 *   GET  /backend/api/claims.php                 -> List incoming & outgoing claims for current user
 *   POST /backend/api/claims.php?action=create   -> Submit a claim on an open item
 *   POST /backend/api/claims.php?action=respond  -> Approve or reject an incoming claim
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/response.php';
require_once dirname(__DIR__) . '/helpers/auth.php';
require_once dirname(__DIR__) . '/models/Item.php';
require_once dirname(__DIR__) . '/models/Claim.php';
require_once dirname(__DIR__) . '/controllers/ClaimController.php';

try {
    $pdo    = getDatabase();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';

    if ($method === 'GET') {
        ClaimController::index($pdo);
    }

    if ($method === 'POST') {
        switch ($action) {
            case '':
            case 'create':
                ClaimController::create($pdo);
                break;
            case 'respond':
                ClaimController::respond($pdo);
                break;
            default:
                jsonError('إجراء طلبات التحقق غير معروف.', 404);
        }
    }

    jsonError('طريقة الطلب غير مسموح بها.', 405);
} catch (Throwable $e) {
    jsonError('خطأ في السيرفر: ' . $e->getMessage(), 500);
}
