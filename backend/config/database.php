<?php
/**
 * Database Connection & Auto-Initialization (PDO + SQLite)
 *
 * Uses a single portable SQLite file stored in `backend/database/lost_found.sqlite`.
 * On the very first request, it automatically creates the tables from `schema.sql`
 * and populates realistic Mansoura Arabic demo records.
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
 * Inserts realistic Mansoura demo accounts and Lost & Found records on first run.
 * Demo credentials:
 *   - adham@athar.local / demo1234
 *   - ahmed@athar.local / demo1234
 */
function seedDemoData(PDO $pdo): void
{
    $existingUsers = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    if ($existingUsers > 0) {
        return;
    }

    $passwordHash = password_hash('demo1234', PASSWORD_DEFAULT);

    // 1. Seed Demo Users (أدهم، أحمد، محمد، علي)
    $userStmt = $pdo->prepare(
        'INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)'
    );

    $userStmt->execute(['أدهم طنطاوي', 'adham@athar.local', '0100 412 8890', $passwordHash]);
    $adhamId = (int) $pdo->lastInsertId();

    $userStmt->execute(['أحمد السيد', 'ahmed@athar.local', '0111 734 2219', $passwordHash]);
    $ahmedId = (int) $pdo->lastInsertId();

    $userStmt->execute(['محمد علي', 'mohamed@athar.local', '0122 509 6140', $passwordHash]);
    $mohamedId = (int) $pdo->lastInsertId();

    $userStmt->execute(['علي محمود', 'ali@athar.local', '0109 628 4310', $passwordHash]);
    $aliId = (int) $pdo->lastInsertId();

    // 2. Seed Sample Lost & Found Items in Mansoura & Dakahlia
    $itemStmt = $pdo->prepare(
        'INSERT INTO items
            (user_id, type, title, category, location, event_date, description, verification_question, image_path, status)
         VALUES
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );

    $sampleItems = [
        [
            $adhamId,
            'found',
            'سماعة رأس لاسلكية رمادي وفضي',
            'إلكترونيات',
            'حي الجامعة، المنصورة — بجوار بوابة توشكى',
            date('Y-m-d', strtotime('-2 days')),
            'تم العثور على السماعة متروكة على طاولة خارجية بأحد كافيهات حي الجامعة حوالي الساعة ٧:٣٠ مساءً. حالتها ممتازة ومحفوظة بأمان لحين تسليمها لصاحبها.',
            'ما هي العلامة التجارية والملصق الصغير الموجود على الجانب الأيسر للسماعة؟',
            'seed-headphones.jpg',
            'open',
        ],
        [
            $ahmedId,
            'found',
            'محفظة جلد طبيعي بني داكن',
            'محافظ وبطاقات',
            'شارع أحمد ماهر، المنصورة — بجوار المكتبات',
            date('Y-m-d', strtotime('-1 day')),
            'وجدتها على الرصيف بشارع أحمد ماهر صباحاً. تحتوي على كارنيهات وبعض الإيصالات — محتفظ بها بأمان كامل لحين التأكد من صاحبها الحقيقي.',
            'ما الاسم المكتوب على الكارنيه الداخلي وما عدد الكروت الموجودة بها؟',
            'seed-wallet.jpg',
            'open',
        ],
        [
            $mohamedId,
            'found',
            'ريموت سيارة ومفاتيح منزل في ميدالية معدنية',
            'مفاتيح',
            'منطقة الاستاد، المنصورة — بجوار البوابة الرئيسية',
            date('Y-m-d', strtotime('-3 days')),
            'مجموعة مفاتيح نحاسية مع ريموت سيارة أسود في حلقة معدنية واحدة، تم العثور عليها بالقرب من مدخل الاستاد الرئيسي.',
            'ما نوع السيارة الخاص بالريموت وكم عدد المفاتيح المرفقة في الميدالية؟',
            'seed-keys.jpg',
            'open',
        ],
        [
            $aliId,
            'lost',
            'ساعة يد كلاسيكية فضية بسوار جلدي أسود',
            'إكسسوارات',
            'طلخا — بجوار كوبري طلخا الجديد',
            date('Y-m-d', strtotime('-4 days')),
            'فقدت ساعتي الكلاسيكية ذات الإطار الفضي والميناء الأبيض والسوار الجلدي الأسود أثناء السير ناحية كوبري طلخا. لها قيمة معنوية كبيرة لدي وأرجو التواصل في حال العثور عليها.',
            null,
            'seed-watch.jpg',
            'open',
        ],
        [
            $mohamedId,
            'lost',
            'حقيبة ظهر قماش كحلي داكن (لابتوب ١٥ بوصة)',
            'حقائب',
            'أجا — موقف المنصورة العمومي',
            date('Y-m-d', strtotime('-5 days')),
            'نسيت حقيبة ظهر كحلي داكنة عند موقف أجا، بداخلها كشاكيل محاضرات وشاحن فضي وملف أوراق مهمة. أرجو ممن عثر عليها التواصل معي فوراً.',
            null,
            'seed-backpack.jpg',
            'open',
        ],
        [
            $adhamId,
            'found',
            'نظارة طبية بإطار معدني رفيع',
            'إكسسوارات',
            'شارع المشاية السفلية، المنصورة — بجوار نادي الجزيرة',
            date('Y-m-d', strtotime('-7 days')),
            'نظارة طبية بإطار معدني رفيع تم العثور عليها متروكة على طاولة بأحد كافيهات المشاية السفلية. تم التحقق من صاحبها وتسليمها له بنجاح.',
            'ما لون الجراب أو العلامة المكتوبة على ذراع النظارة؟',
            'seed-glasses.jpg',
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

    // أحمد يطلب استلام السماعة التي وجدها أدهم في حي الجامعة
    $claimStmt->execute([
        $itemIds[0],
        $ahmedId,
        'السماعة نوعها سوني وعليها ملصق مثلث صغير أحمر على الجانب الأيسر. نسيتها على الترابيزة في حي الجامعة بعد المحاضرة مباشرة.',
        '0111 734 2219 / ahmed@athar.local',
        'pending',
    ]);
}
