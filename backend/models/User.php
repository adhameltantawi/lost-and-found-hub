<?php
/**
 * User Model
 * Handles all SQL queries for the `users` table using PDO Prepared Statements.
 */

declare(strict_types=1);

class UserModel
{
    public static function findByEmail(PDO $pdo, string $email): ?array
    {
        $stmt = $pdo->prepare('SELECT * FROM users WHERE lower(email) = lower(?) LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        return $user ?: null;
    }

    public static function findById(PDO $pdo, int $id): ?array
    {
        $stmt = $pdo->prepare('SELECT id, full_name, email, phone, created_at FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $user = $stmt->fetch();

        return $user ?: null;
    }

    public static function create(
        PDO $pdo,
        string $fullName,
        string $email,
        string $phone,
        string $passwordHash
    ): int {
        $stmt = $pdo->prepare(
            'INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)'
        );
        $stmt->execute([$fullName, strtolower($email), $phone, $passwordHash]);

        return (int) $pdo->lastInsertId();
    }
}
