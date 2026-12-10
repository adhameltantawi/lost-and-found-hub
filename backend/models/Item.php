<?php
/**
 * Item Model
 * Handles all SQL queries for the `items` table using PDO Prepared Statements.
 */

declare(strict_types=1);

class ItemModel
{
    /**
     * Fetches a filtered list of Lost & Found items.
     * Note: Never selects reporter email/phone publicly to protect user privacy.
     */
    public static function getAll(PDO $pdo, array $filters = []): array
    {
        $sql = '
            SELECT
                i.id,
                i.user_id,
                i.type,
                i.title,
                i.category,
                i.location,
                i.event_date,
                i.description,
                i.verification_question,
                i.image_path,
                i.status,
                i.created_at,
                u.full_name AS reporter_name,
                (SELECT COUNT(*) FROM claims c WHERE c.item_id = i.id) AS claims_count
            FROM items i
            INNER JOIN users u ON u.id = i.user_id
            WHERE 1 = 1
        ';

        $params = [];

        if (!empty($filters['type']) && in_array($filters['type'], ['found', 'lost'], true)) {
            $sql .= ' AND i.type = ?';
            $params[] = $filters['type'];
        }

        if (!empty($filters['category']) && $filters['category'] !== 'all') {
            $sql .= ' AND i.category = ?';
            $params[] = $filters['category'];
        }

        if (!empty($filters['status']) && in_array($filters['status'], ['open', 'returned'], true)) {
            $sql .= ' AND i.status = ?';
            $params[] = $filters['status'];
        }

        if (!empty($filters['user_id'])) {
            $sql .= ' AND i.user_id = ?';
            $params[] = (int) $filters['user_id'];
        }

        if (!empty($filters['search'])) {
            $sql .= ' AND (
                i.title       LIKE ? OR
                i.description LIKE ? OR
                i.location    LIKE ? OR
                i.category    LIKE ?
            )';
            $term = '%' . $filters['search'] . '%';
            array_push($params, $term, $term, $term, $term);
        }

        $sql .= ' ORDER BY i.created_at DESC, i.id DESC';

        if (!empty($filters['limit']) && (int) $filters['limit'] > 0) {
            $sql .= ' LIMIT ' . min((int) $filters['limit'], 50);
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchAll();
    }

    /**
     * Fetches a single item by ID along with reporter details.
     * The Controller decides whether reporter contact info can be revealed.
     */
    public static function findById(PDO $pdo, int $id): ?array
    {
        $stmt = $pdo->prepare('
            SELECT
                i.*,
                u.full_name AS reporter_name,
                u.email     AS reporter_email,
                u.phone     AS reporter_phone,
                (SELECT COUNT(*) FROM claims c WHERE c.item_id = i.id) AS claims_count
            FROM items i
            INNER JOIN users u ON u.id = i.user_id
            WHERE i.id = ?
            LIMIT 1
        ');
        $stmt->execute([$id]);
        $item = $stmt->fetch();

        return $item ?: null;
    }

    public static function create(PDO $pdo, array $data): int
    {
        $stmt = $pdo->prepare('
            INSERT INTO items
                (user_id, type, title, category, location, event_date, description, verification_question, image_path)
            VALUES
                (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');

        $stmt->execute([
            $data['user_id'],
            $data['type'],
            $data['title'],
            $data['category'],
            $data['location'],
            $data['event_date'],
            $data['description'],
            $data['verification_question'],
            $data['image_path'],
        ]);

        return (int) $pdo->lastInsertId();
    }

    public static function updateStatus(PDO $pdo, int $id, string $status): bool
    {
        $stmt = $pdo->prepare('UPDATE items SET status = ? WHERE id = ?');
        return $stmt->execute([$status, $id]);
    }

    public static function delete(PDO $pdo, int $id): bool
    {
        $stmt = $pdo->prepare('DELETE FROM items WHERE id = ?');
        return $stmt->execute([$id]);
    }

    /**
     * Returns live counts for the homepage hero and stats bar.
     */
    public static function getStats(PDO $pdo): array
    {
        $row = $pdo->query("
            SELECT
                COUNT(*) AS total_items,
                SUM(CASE WHEN type = 'found' AND status = 'open' THEN 1 ELSE 0 END) AS found_open,
                SUM(CASE WHEN type = 'lost'  AND status = 'open' THEN 1 ELSE 0 END) AS lost_open,
                SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) AS returned_items
            FROM items
        ")->fetch();

        return [
            'total_items'    => (int) ($row['total_items'] ?? 0),
            'found_open'     => (int) ($row['found_open'] ?? 0),
            'lost_open'      => (int) ($row['lost_open'] ?? 0),
            'returned_items' => (int) ($row['returned_items'] ?? 0),
        ];
    }
}
