<?php
/**
 * Database Connection & Auto-Initialization (PDO + SQLite)
 *
 * Uses a single portable SQLite file stored in `backend/database/lost_found.sqlite`.
 * On the very first request, it automatically creates the tables from `schema.sql`
 * and populates sample demo records so the app is ready immediately.
 */

declare(strict_types=1);

function getDatabase(): PDO
{
    static $pdo = null;

    if ($pdo !== null) {
        return $pdo;
    }

    if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        throw new RuntimeException(
            'PHP SQLite PDO driver is not enabled. Uncomment "extension=pdo_sqlite" in php.ini and restart your server.'
        );
    }

    $dbDir  = dirname(__DIR__) . '/database';
    $dbPath = $dbDir . '/lost_found.sqlite';

    if (!is_dir($dbDir)) {
        mkdir($dbDir, 0755, true);
    }

    $isNewDatabase = !file_exists($dbPath) || filesize($dbPath) === 0;

    $pdo = new PDO('sqlite:' . $dbPath, null, null, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    // Always enable foreign key enforcement in SQLite
    $pdo->exec('PRAGMA foreign_keys = ON;');

    if ($isNewDatabase) {
        initializeSchema($pdo);
        seedDemoData($pdo);
    }

    return $pdo;
}

/**
 * Runs schema.sql to build all tables and indexes.
 */
function initializeSchema(PDO $pdo): void
{
    $schemaPath = dirname(__DIR__) . '/database/schema.sql';
    $sql = file_get_contents($schemaPath);

    if ($sql === false) {
        throw new RuntimeException('Could not read database schema file.');
    }

    $pdo->exec($sql);
}

/**
 * Inserts realistic demo accounts and Lost & Found records on first run.
 * Demo credentials:
 *   - layla@trace.local / demo1234
 *   - omar@trace.local  / demo1234
 */
function seedDemoData(PDO $pdo): void
{
    $existingUsers = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    if ($existingUsers > 0) {
        return;
    }

    $passwordHash = password_hash('demo1234', PASSWORD_DEFAULT);

    // 1. Seed Demo Users
    $userStmt = $pdo->prepare(
        'INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)'
    );

    $userStmt->execute(['Layla Mansour', 'layla@trace.local', '+20 100 412 8890', $passwordHash]);
    $laylaId = (int) $pdo->lastInsertId();

    $userStmt->execute(['Omar Hassan', 'omar@trace.local', '+20 111 734 2219', $passwordHash]);
    $omarId = (int) $pdo->lastInsertId();

    $userStmt->execute(['Nadia Karim', 'nadia@trace.local', '+20 122 509 6140', $passwordHash]);
    $nadiaId = (int) $pdo->lastInsertId();

    // 2. Seed Sample Lost & Found Items
    $itemStmt = $pdo->prepare(
        'INSERT INTO items
            (user_id, type, title, category, location, event_date, description, verification_question, image_path, status)
         VALUES
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );

    $sampleItems = [
        [
            $laylaId,
            'found',
            'Matte Black Over-Ear Wireless Headphones',
            'Electronics',
            'Zamalek Coffee District, Cairo',
            date('Y-m-d', strtotime('-2 days')),
            'Found left on an outdoor corner table near the bakery entrance around 7:30 PM. Still inside a soft protective pouch with minor wear on the headband.',
            'What brand name and small sticker are on the left earcup?',
            'seed-headphones.jpg',
            'open',
        ],
        [
            $omarId,
            'found',
            'Dark Leather Bi-Fold Wallet',
            'Wallets & IDs',
            'Maadi Metro Station — Platform 2',
            date('Y-m-d', strtotime('-1 day')),
            'Picked up near the ticket turnstiles during morning rush hour. Contains transit cards and folded receipts — kept safely sealed until verified by the owner.',
            'What initials are embossed inside the lower right corner?',
            'seed-wallet.svg',
            'open',
        ],
        [
            $nadiaId,
            'found',
            'Car Key Fob & Brass House Keys',
            'Keys',
            'Downtown Bookshop Arcade',
            date('Y-m-d', strtotime('-3 days')),
            'Set of three keys attached to a black keyless car fob on a matte black split ring. Handed in near the courtyard steps.',
            'Which car brand logo is on the key fob and what color is the small tag?',
            'seed-keys.svg',
            'open',
        ],
        [
            $laylaId,
            'lost',
            'Brushed Steel Analog Wristwatch',
            'Accessories',
            'New Cairo City Park — West Walkway',
            date('Y-m-d', strtotime('-4 days')),
            'Lost my minimalist steel wristwatch with a black leather strap while jogging near the south fountain. It has deep sentimental value — please reach out if found.',
            null,
            'seed-watch.svg',
            'open',
        ],
        [
            $omarId,
            'lost',
            'Charcoal Canvas Laptop Backpack (15")',
            'Bags',
            'Heliopolis Korba Tram Stop',
            date('Y-m-d', strtotime('-5 days')),
            'Left a dark gray canvas backpack on the bench while boarding. Contains university notebooks, a silver charger, and a sketch folder.',
            null,
            null,
            'open',
        ],
        [
            $nadiaId,
            'found',
            'Silver Prescription Eyeglasses in Hard Case',
            'Accessories',
            'Opera House Metro Exit',
            date('Y-m-d', strtotime('-7 days')),
            'Thin silver metallic frames found inside a dark navy hard case near the west staircase. Safely returned after verification.',
            'What color is the cleaning cloth inside the case?',
            null,
            'returned',
        ],
    ];

    $itemIds = [];
    foreach ($sampleItems as $item) {
        $itemStmt->execute($item);
        $itemIds[] = (int) $pdo->lastInsertId();
    }

    // 3. Seed One Sample Pending Claim (so Dashboard immediately demonstrates the claim workflow)
    $claimStmt = $pdo->prepare(
        'INSERT INTO claims (item_id, claimant_id, message, contact_info, status)
         VALUES (?, ?, ?, ?, ?)'
    );

    // Omar claims Layla's found headphones
    $claimStmt->execute([
        $itemIds[0],
        $omarId,
        'These are Sony WH-1000XM4 headphones with a tiny red vinyl triangle sticker on the left cup. I left them right after closing my laptop.',
        '+20 111 734 2219 / omar@trace.local',
        'pending',
    ]);
}
