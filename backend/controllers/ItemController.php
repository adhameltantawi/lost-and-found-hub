<?php
/**
 * Item Controller
 * Handles browsing, viewing, creating, updating status, and deleting Lost & Found reports.
 */

declare(strict_types=1);

class ItemController
{
    private const ALLOWED_CATEGORIES = [
        'Electronics',
        'Wallets & IDs',
        'Keys',
        'Bags',
        'Accessories',
        'Documents',
        'Other',
    ];

    public static function stats(PDO $pdo): void
    {
        $stats = ItemModel::getStats($pdo);
        jsonSuccess(['stats' => $stats]);
    }

    public static function index(PDO $pdo): void
    {
        $filters = [
            'search'   => trim((string) ($_GET['search'] ?? '')),
            'type'     => trim((string) ($_GET['type'] ?? '')),
            'category' => trim((string) ($_GET['category'] ?? '')),
            'status'   => trim((string) ($_GET['status'] ?? '')),
            'limit'    => isset($_GET['limit']) ? (int) $_GET['limit'] : 0,
        ];

        // If `mine=1`, return only the logged-in user's reports (used in Dashboard)
        if (!empty($_GET['mine'])) {
            $user = requireAuth();
            $filters['user_id'] = $user['id'];
        }

        $items = ItemModel::getAll($pdo, $filters);
        jsonSuccess(['items' => $items]);
    }

    public static function show(PDO $pdo, int $id): void
    {
        if ($id <= 0) {
            jsonError('Invalid item ID.', 400);
        }

        $item = ItemModel::findById($pdo, $id);
        if ($item === null) {
            jsonError('Item report not found.', 404);
        }

        $currentUser      = getCurrentUser();
        $isOwner          = $currentUser !== null && (int) $item['user_id'] === $currentUser['id'];
        $hasApprovedClaim = $currentUser !== null && ClaimModel::hasApprovedClaim($pdo, $id, $currentUser['id']);
        $hasActiveClaim   = $currentUser !== null && ClaimModel::hasActiveClaim($pdo, $id, $currentUser['id']);

        // Privacy rule: hide reporter contact details unless viewer is the owner or has an approved claim
        if (!$isOwner && !$hasApprovedClaim) {
            unset($item['reporter_phone'], $item['reporter_email']);
        }

        $item['is_owner']           = $isOwner;
        $item['has_approved_claim'] = $hasApprovedClaim;
        $item['has_active_claim']   = $hasActiveClaim;

        jsonSuccess(['item' => $item]);
    }

    public static function create(PDO $pdo): void
    {
        $user = requireAuth();
        $data = getRequestData();

        $type        = cleanString($data, 'type', 10);
        $title       = cleanString($data, 'title', 140);
        $category    = cleanString($data, 'category', 50);
        $location    = cleanString($data, 'location', 140);
        $eventDate   = cleanString($data, 'event_date', 20);
        $description = cleanString($data, 'description', 1500);
        $question    = cleanString($data, 'verification_question', 250);

        $errors = [];
        if (!in_array($type, ['found', 'lost'], true)) {
            $errors['type'] = 'Report type must be Found or Lost.';
        }
        if (strlen($title) < 3) {
            $errors['title'] = 'Title must be at least 3 characters.';
        }
        if (!in_array($category, self::ALLOWED_CATEGORIES, true)) {
            $errors['category'] = 'Please select a valid category.';
        }
        if (strlen($location) < 2) {
            $errors['location'] = 'Please provide where the item was found or lost.';
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $eventDate)) {
            $errors['event_date'] = 'Please select a valid date.';
        }
        if (strlen($description) < 10) {
            $errors['description'] = 'Please add a short description (at least 10 characters).';
        }

        if (!empty($errors)) {
            jsonError('Please complete all required fields.', 422, $errors);
        }

        // Handle optional image upload
        $imagePath = handleImageUpload('image');

        $newId = ItemModel::create($pdo, [
            'user_id'               => $user['id'],
            'type'                  => $type,
            'title'                 => $title,
            'category'              => $category,
            'location'              => $location,
            'event_date'            => $eventDate,
            'description'           => $description,
            'verification_question' => $type === 'found' && $question !== '' ? $question : null,
            'image_path'            => $imagePath,
        ]);

        $created = ItemModel::findById($pdo, $newId);
        jsonSuccess(['item' => $created], 'Report published successfully.', 201);
    }

    public static function updateStatus(PDO $pdo): void
    {
        $user   = requireAuth();
        $data   = getRequestData();
        $id     = (int) ($data['id'] ?? 0);
        $status = cleanString($data, 'status', 20);

        if ($id <= 0 || !in_array($status, ['open', 'returned'], true)) {
            jsonError('Invalid item ID or status.', 400);
        }

        $item = ItemModel::findById($pdo, $id);
        if ($item === null) {
            jsonError('Item not found.', 404);
        }

        if ((int) $item['user_id'] !== $user['id']) {
            jsonError('You can only update your own reports.', 403);
        }

        ItemModel::updateStatus($pdo, $id, $status);
        jsonSuccess(['id' => $id, 'status' => $status], 'Item status updated.');
    }

    public static function delete(PDO $pdo): void
    {
        $user = requireAuth();
        $data = getRequestData();
        $id   = (int) ($data['id'] ?? 0);

        if ($id <= 0) {
            jsonError('Invalid item ID.', 400);
        }

        $item = ItemModel::findById($pdo, $id);
        if ($item === null) {
            jsonError('Item not found.', 404);
        }

        if ((int) $item['user_id'] !== $user['id']) {
            jsonError('You can only delete your own reports.', 403);
        }

        // Remove user-uploaded image file from disk (preserve seeded sample images)
        if (!empty($item['image_path']) && strpos((string) $item['image_path'], 'item_') === 0) {
            $fullPath = dirname(__DIR__) . '/uploads/' . basename((string) $item['image_path']);
            if (is_file($fullPath)) {
                @unlink($fullPath);
            }
        }

        ItemModel::delete($pdo, $id);
        jsonSuccess(['id' => $id], 'Report deleted successfully.');
    }
}
