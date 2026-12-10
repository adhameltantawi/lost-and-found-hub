<?php
/**
 * Database Connection & Auto-Initialization (PDO + SQLite)
 *
 * Uses a single portable SQLite file stored in `backend/database/lost_found.sqlite`.
 * On the very first request, it automatically creates the tables from `schema.sql`
 * and populates sample Arabic demo records so the app is ready immediately.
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
            'مشغّل SQLite PDO غير مفعّل في PHP. يرجى تفعيل "extension=pdo_sqlite" في ملف php.ini وإعادة تشغيل السيرفر.'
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
        throw new RuntimeException('تعذر قراءة ملف هيكلة قاعدة البيانات schema.sql.');
    }

    $pdo->exec($sql);
}

/**
 * Inserts realistic Arabic demo accounts and Lost & Found records on first run.
 * Demo credentials:
 *   - layla@athar.local / demo1234
 *   - omar@athar.local  / demo1234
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

    $userStmt->execute(['ليلى منصور', 'layla@athar.local', '0100 412 8890', $passwordHash]);
    $laylaId = (int) $pdo->lastInsertId();

    $userStmt->execute(['عمر حسن', 'omar@athar.local', '0111 734 2219', $passwordHash]);
    $omarId = (int) $pdo->lastInsertId();

    $userStmt->execute(['نادية كريم', 'nadia@athar.local', '0122 509 6140', $passwordHash]);
    $nadiaId = (int) $pdo->lastInsertId();

    // 2. Seed Sample Lost & Found Items (Arabic)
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
            'سماعة رأس لاسلكية رمادي داكن',
            'إلكترونيات',
            'منطقة مقاهي الزمالك، القاهرة',
            date('Y-m-d', strtotime('-2 days')),
            'تم العثور على السماعة متروكة على طاولة خارجية بجوار مدخل المخبز حوالي الساعة ٧:٣٠ مساءً. حالتها ممتازة وداخل جراب قماش خفيف.',
            'ما هي العلامة التجارية والملصق الصغير الموجود على الجانب الأيسر للسماعة؟',
            'seed-headphones.jpg',
            'open',
        ],
        [
            $omarId,
            'found',
            'محفظة جلد طبيعي بني داكن',
            'محافظ وبطاقات',
            'محطة مترو المعادي — رصيف ٢',
            date('Y-m-d', strtotime('-1 day')),
            'وجدتها بالقرب من بوابات التذاكر في الصباح. تحتوي على كروت مواصلات وإيصالات — محتفظ بها بأمان كامل لحين التأكد من صاحبها الحقيقي.',
            'ما هي الحروف المحفورة في الزاوية الداخلية للمحفظة؟',
            'seed-wallet.svg',
            'open',
        ],
        [
            $nadiaId,
            'found',
            'ميدالية بها ريموت سيارة ومفاتيح منزل',
            'مفاتيح',
            'ممر المكتبات — وسط البلد',
            date('Y-m-d', strtotime('-3 days')),
            'مجموعة مفاتيح نحاسية مع ريموت سيارة أسود في حلقة معدنية واحدة، تم العثور عليها عند درجات المدخل الرئيسي.',
            'ما نوع شعار السيارة الموجود على الريموت وما لون الميدالية الصغيرة المرفقة؟',
            'seed-keys.svg',
            'open',
        ],
        [
            $laylaId,
            'lost',
            'ساعة يد كلاسيكية فضية بسوار أسود',
            'إكسسوارات',
            'حديقة القاهرة الجديدة — الممشى الغربي',
            date('Y-m-d', strtotime('-4 days')),
            'فقدت ساعتي الكلاسيكية ذات الإطار الفضي والسوار الجلدي الأسود أثناء المشي بالقرب من النافورة الجنوبية. لها قيمة معنوية كبيرة لدي وأرجو التواصل في حال العثور عليها.',
            null,
            'seed-watch.svg',
            'open',
        ],
        [
            $omarId,
            'lost',
            'حقيبة ظهر قماش رمادي (لابتوب ١٥ بوصة)',
            'حقائب',
            'الكوربة، مصر الجديدة — بجوار الموقف',
            date('Y-m-d', strtotime('-5 days')),
            'نسيت حقيبة ظهر رمادية داكنة على المقعد، بداخلها كراسات جامعية وشاحن فضي وملف رسومات. أرجو ممن وجدها التواصل معي.',
            null,
            null,
            'open',
        ],
        [
            $nadiaId,
            'found',
            'نظارة طبية بإطار معدني فضي داخل علبة كحلي',
            'إكسسوارات',
            'مخرج مترو الأوبرا — الجهة الغربية',
            date('Y-m-d', strtotime('-7 days')),
            'نظارة طبية بإطار رفيع داخل علبة صلبة لونها كحلي داكن. تم التحقق من صاحبها وتسليمها له بنجاح.',
            'ما لون منديل تنظيف العدسات الموجود داخل العلبة؟',
            null,
            'returned',
        ],
    ];

    $itemIds = [];
    foreach ($sampleItems as $item) {
        $itemStmt->execute($item);
        $itemIds[] = (int) $pdo->lastInsertId();
    }

    // 3. Seed One Sample Pending Claim (so Dashboard immediately shows the approval workflow)
    $claimStmt = $pdo->prepare(
        'INSERT INTO claims (item_id, claimant_id, message, contact_info, status)
         VALUES (?, ?, ?, ?, ?)'
    );

    // Omar claims Layla's found headphones
    $claimStmt->execute([
        $itemIds[0],
        $omarId,
        'السماعة نوعها سوني WH-1000XM4 وعليها ملصق مثلث صغير أحمر على الجانب الأيسر. نسيتها بعد ما قفلت اللابتوب مباشرة.',
        '0111 734 2219 / omar@athar.local',
        'pending',
    ]);
}
