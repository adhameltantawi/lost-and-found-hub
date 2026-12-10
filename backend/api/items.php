<?php
/**
 * Items API Endpoint
 *
 * Routes:
 *   GET  /backend/api/items.php                  -> List items (with optional search/type/category/status/mine/limit)
 *   GET  /backend/api/items.php?action=stats     -> Live archive statistics
 *   GET  /backend/api/items.php?id=1             -> Single item details
 *   POST /backend/api/items.php?action=create    -> Publish a new Found or Lost report (multipart/form-data)
 *   POST /backend/api/items.php?action=status    -> Update item status (open / returned)
 *   POST /backend/api/items.php?action=delete    -> Delete an item report
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/helpers/response.php';
require_once dirname(__DIR__) . '/helpers/auth.php';
require_once dirname(__DIR__) . '/helpers/upload.php';
require_once dirname(__DIR__) . '/models/Item.php';
require_once dirname(__DIR__) . '/models/Claim.php';
require_once dirname(__DIR__) . '/controllers/ItemController.php';

try {
    $pdo    = getDatabase();
    $method = $_SERVER['REQUEST_METHOD'];
    $action = $_GET['action'] ?? '';

    if ($method === 'GET') {
        if ($action === 'stats') {
            ItemController::stats($pdo);
        }

        if (isset($_GET['id'])) {
            ItemController::show($pdo, (int) $_GET['id']);
        }

        ItemController::index($pdo);
    }

    if ($method === 'POST') {
        switch ($action) {
            case '':
            case 'create':
                ItemController::create($pdo);
                break;
            case 'status':
                ItemController::updateStatus($pdo);
                break;
            case 'delete':
                ItemController::delete($pdo);
                break;
            default:
                jsonError('إجراء البلاغات غير معروف.', 404);
        }
    }

    jsonError('طريقة الطلب غير مسموح بها.', 405);
} catch (Throwable $e) {
    jsonError('خطأ في السيرفر: ' . $e->getMessage(), 500);
}
