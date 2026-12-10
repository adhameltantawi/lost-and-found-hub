<?php
/**
 * Claim Model
 * Handles all SQL queries for the `claims` table using PDO Prepared Statements.
 */

declare(strict_types=1);

class ClaimModel
{
    public static function create(
        PDO $pdo,
        int $itemId,
        int $claimantId,
        string $message,
        string $contactInfo
    ): int {
        $stmt = $pdo->prepare('
            INSERT INTO claims (item_id, claimant_id, message, contact_info)
            VALUES (?, ?, ?, ?)
        ');
        $stmt->execute([$itemId, $claimantId, $message, $contactInfo]);

        return (int) $pdo->lastInsertId();
    }

    /**
     * Prevents a user from sending multiple pending/approved claims for the same item.
     */
    public static function hasActiveClaim(PDO $pdo, int $itemId, int $claimantId): bool
    {
        $stmt = $pdo->prepare("
            SELECT COUNT(*)
            FROM claims
            WHERE item_id = ? AND claimant_id = ? AND status IN ('pending', 'approved')
        ");
        $stmt->execute([$itemId, $claimantId]);

        return (int) $stmt->fetchColumn() > 0;
    }

    /**
     * Checks if a user already has an approved claim on an item (used to unlock owner contact).
     */
    public static function hasApprovedClaim(PDO $pdo, int $itemId, int $claimantId): bool
    {
        $stmt = $pdo->prepare("
            SELECT COUNT(*)
            FROM claims
            WHERE item_id = ? AND claimant_id = ? AND status = 'approved'
        ");
        $stmt->execute([$itemId, $claimantId]);

        return (int) $stmt->fetchColumn() > 0;
    }

    public static function findById(PDO $pdo, int $claimId): ?array
    {
        $stmt = $pdo->prepare('
            SELECT
                c.*,
                i.user_id AS item_owner_id,
                i.title   AS item_title,
                i.status  AS item_status
            FROM claims c
            INNER JOIN items i ON i.id = c.item_id
            WHERE c.id = ?
            LIMIT 1
        ');
        $stmt->execute([$claimId]);
        $claim = $stmt->fetch();

        return $claim ?: null;
    }

    /**
     * Lists all claims submitted BY other users on items posted by `$ownerId`.
     */
    public static function getIncomingForOwner(PDO $pdo, int $ownerId): array
    {
        $stmt = $pdo->prepare('
            SELECT
                c.id,
                c.item_id,
                c.message,
                c.contact_info,
                c.status,
                c.created_at,
                i.title  AS item_title,
                i.type   AS item_type,
                i.status AS item_status,
                u.full_name AS claimant_name
            FROM claims c
            INNER JOIN items i ON i.id = c.item_id
            INNER JOIN users u ON u.id = c.claimant_id
            WHERE i.user_id = ?
            ORDER BY c.created_at DESC, c.id DESC
        ');
        $stmt->execute([$ownerId]);

        return $stmt->fetchAll();
    }

    /**
     * Lists all claims submitted BY `$claimantId` on other users' items.
     * Owner phone & email are ONLY exposed when the claim status is `approved`.
     */
    public static function getOutgoingForUser(PDO $pdo, int $claimantId): array
    {
        $stmt = $pdo->prepare("
            SELECT
                c.id,
                c.item_id,
                c.message,
                c.contact_info,
                c.status,
                c.created_at,
                i.title    AS item_title,
                i.type     AS item_type,
                i.location AS item_location,
                i.status   AS item_status,
                owner.full_name AS owner_name,
                CASE WHEN c.status = 'approved' THEN owner.phone ELSE NULL END AS owner_phone,
                CASE WHEN c.status = 'approved' THEN owner.email ELSE NULL END AS owner_email
            FROM claims c
            INNER JOIN items i     ON i.id = c.item_id
            INNER JOIN users owner ON owner.id = i.user_id
            WHERE c.claimant_id = ?
            ORDER BY c.created_at DESC, c.id DESC
        ");
        $stmt->execute([$claimantId]);

        return $stmt->fetchAll();
    }

    public static function updateStatus(PDO $pdo, int $claimId, string $status): bool
    {
        $stmt = $pdo->prepare('UPDATE claims SET status = ? WHERE id = ?');
        return $stmt->execute([$status, $claimId]);
    }
}
