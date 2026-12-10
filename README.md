# أثر. — منصة المفقودات والموجودات (Lost & Found Hub)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![PHP](https://img.shields.io/badge/PHP_7.4%2F8.x-777BB4?style=flat-square&logo=php&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite_PDO-003B57?style=flat-square&logo=sqlite&logoColor=white)

منصة ويب عربية بالكامل (**RTL**) بتصميم فاتح دافئ ونظيف لعرض المفقودات والموجودات، تساعد من يجد غرضاً مفقوداً على نشره بأمان، وتتيح لصاحبه البحث عنه وإثبات ملكيته بخصوصية تامة قبل مشاركة بيانات التواصل.

المشروع مبني بالكامل باستخدام **HTML5 + CSS3 + Vanilla JavaScript + PHP (SQLite PDO)** بدون أي Frameworks خارجية، مع **فصل تام** بين الـ `frontend/` والـ `backend/` وهيكل كود واضح وسهل الشرح في المناقشة.

---

## المميزات الأساسية

- **تصميم فاتح مريح وموثوق بالعربية (Light Editorial RTL)** — خلفية دافئة `#F7F6F2`، كروت بيضاء واضحة، خط `Cairo` العربي، ولون أخضر بترولي `#0F766E` للثقة والموجودات مع مرجاني `#C83E2B` لبلاغات المفقودات.
- **أرشيف حي مع بحث وفلترة فورية** — بحث لحظي بالكلمات المفتاحية مع فلترة حسب النوع (الكل / موجودات / مفقودات)، التصنيف، وحالة البلاغ (مفتوح / تم التسليم).
- **نشر البلاغات ورفع الصور بأمان** — إمكانية نشر غرض «تم العثور عليه» أو «مفقود» مع معاينة فورية للصورة قبل الرفع (التحقق من الحجم بحد أقصى 3 MB وفحص البايتات الحقيقية عبر `getimagesize()` وتسمية عشوائية آمنة).
- **نظام إثبات الملكية والخصوصية (Claim Protocol)** —
  - تبقى أرقام الهواتف والإيميلات **مخفية** في الصفحات العامة.
  - يضيف صاحب البلاغ **سؤال تحقق سري** اختيارياً.
  - يرسل المطالِب إجابته في طلب تحقق، ويقوم صاحب البلاغ بالـ **موافقة** أو **الرفض** من لوحة التحكم.
  - فور الموافقة، تنفتح بيانات التواصل للطرفين ويُحدّث الغرض إلى **«تم التسليم»**.
- **قاعدة بيانات SQLite بدون إعدادات** — ملف واحد (`backend/database/lost_found.sqlite`) يُنشأ تلقائياً مع بيانات تجريبية عربية كاملة في أول تشغيل.

---

## تقسيمة المشروع (`frontend/` منفصل عن `backend/`)

```text
lost-and-found-hub/
├── index.php                        # تحويل تلقائي إلى frontend/index.html
├── .gitignore                       # يستبعد ملفات الداتابيز المحلية والصور التجريبية
├── README.md                        # توثيق المشروع وملخص المناقشة
│
├── frontend/                        # طبقة الواجهة (HTML + CSS + Vanilla JS فقط بدون PHP)
│   ├── index.html                   # الصفحة الرئيسية (Hero + الإحصائيات + خطوات العمل + أحدث البلاغات)
│   ├── browse.html                  # الأرشيف العام مع البحث والفلترة
│   ├── item.html                    # صفحة تفاصيل البلاغ ونموذج إثبات الملكية
│   ├── report.html                  # نموذج نشر بلاغ جديد مع معاينة الصورة
│   ├── dashboard.html               # لوحة التحكم (بلاغاتي + طلبات واردة + طلباتي المرسلة)
│   ├── auth.html                    # تسجيل الدخول وإنشاء الحساب + أزرار حسابات التجربة
│   ├── assets/images/               # صورة الـ Hero الفاتحة والـ Placeholder
│   ├── css/
│   │   ├── variables.css            # متغيرات الألوان والخطوط والمسافات
│   │   ├── base.css                 # القواعد العامة وتنسيقات RTL
│   │   ├── components.css           # الشريط العلوي، الأزرار، الكروت، الشارات، النماذج، الإشعارات
│   │   └── pages.css                # تنسيقات الصفحات المتجاوبة
│   └── js/
│       ├── api.js                   # طبقة fetch() موحدة للتواصل مع PHP API
│       ├── ui.js                    # أدوات مشتركة (حماية XSS بـ escapeHtml، الساعة، الـ Toasts)
│       ├── home.js                  # منطق الصفحة الرئيسية
│       ├── browse.js                # منطق البحث والفلترة
│       ├── item.js                  # منطق التفاصيل وطلب التحقق
│       ├── report.js                # منطق رفع البلاغ والصورة
│       ├── dashboard.js             # منطق إدارة البلاغات وقبول/رفض الطلبات
│       └── auth.js                  # منطق تسجيل الدخول والتسجيل
│
└── backend/                         # طبقة السيرفر (PHP JSON REST API فقط بدون HTML)
    ├── config/
    │   └── database.php             # اتصال PDO SQLite + بناء الجداول والبيانات التجريبية تلقائياً
    ├── helpers/
    │   ├── response.php             # دوال إرجاع JSON موحد وتنظيف المدخلات
    │   ├── auth.php                 # إدارة جلسات PHP Sessions بشكل آمن (HttpOnly)
    │   └── upload.php               # التحقق الآمن من الصور المرفوعة وحفظها
    ├── models/                      # طبقة قاعدة البيانات (المكان الوحيد لكتابة SQL)
    │   ├── User.php                 # استعلامات جدول users
    │   ├── Item.php                 # استعلامات جدول items والإحصائيات
    │   └── Claim.php                # استعلامات جدول claims والطلبات الواردة/الصادرة
    ├── controllers/                 # منطق العمل والتحقق والصلاحيات
    │   ├── AuthController.php
    │   ├── ItemController.php
    │   └── ClaimController.php
    ├── api/                         # نقاط الدخول للـ REST API
    │   ├── auth.php                 # تسجيل، دخول، خروج، المستخدم الحالي
    │   ├── items.php                # عرض، بحث، إحصائيات، إضافة، تحديث حالة، حذف
    │   └── claims.php               # عرض الطلبات، إرسال طلب، قبول/رفض
    ├── database/
    │   ├── schema.sql               # هيكلة قاعدة البيانات (3 جداول)
    │   └── lost_found.sqlite        # يُنشأ تلقائياً في أول تشغيل
    └── uploads/                     # صور البلاغات
```

---

## هيكلة قاعدة البيانات (3 جداول فقط)

```mermaid
erDiagram
    USERS ||--o{ ITEMS : "ينشر"
    USERS ||--o{ CLAIMS : "يرسل"
    ITEMS ||--o{ CLAIMS : "يتلقى"

    USERS {
        int id PK
        string full_name
        string email UK
        string phone
        string password_hash
        datetime created_at
    }

    ITEMS {
        int id PK
        int user_id FK
        string type "found | lost"
        string title
        string category
        string location
        string event_date
        text description
        text verification_question
        string image_path
        string status "open | returned"
        datetime created_at
    }

    CLAIMS {
        int id PK
        int item_id FK
        int claimant_id FK
        text message
        string contact_info
        string status "pending | approved | rejected"
        datetime created_at
    }
```

---

## طريقة التشغيل محلياً

### الطريقة الأولى: سيرفر PHP المدمج (الأسرع)
```bash
git clone https://github.com/adhameltantawi/lost-and-found-hub.git
cd lost-and-found-hub
php -S localhost:8000
```
ثم افتح المتصفح على: **http://localhost:8000**

### الطريقة الثانية: XAMPP / Laragon / WAMP
1. انسخ فولدر المشروع داخل `htdocs` (مثلاً `C:\xampp\htdocs\lost-and-found-hub`).
2. تأكد من تفعيل `extension=pdo_sqlite` في ملف `php.ini`.
3. شغّل **Apache** فقط (لا تحتاج تشغيل MySQL).
4. افتح **http://localhost/lost-and-found-hub**.

---

## حسابات تجريبية جاهزة للمناقشة

| الدور | البريد الإلكتروني | كلمة المرور | ماذا تعرض للدكتور؟ |
| --- | --- | --- | --- |
| **صاحب بلاغ (أدهم)** | `adham@athar.local` | `demo1234` | نشر «سماعة رأس لاسلكية» في حي الجامعة بالمنصورة وعليها طلب تحقق قيد الانتظار من أحمد — افتح **لوحة التحكم ← طلبات واردة** واضغط **موافقة**. |
| **صاحب الطلب (أحمد)** | `ahmed@athar.local` | `demo1234` | بعد موافقة أدهم، ادخل بحساب أحمد لترى رقم هاتف وإيميل أدهم **مفتوحين تلقائياً** في **طلباتي المرسلة**! |

---

## أهم نقاط الأمان والهندسة (للمناقشة)

- **الحماية من SQL Injection:** جميع الاستعلامات في `backend/models/` تستخدم **PDO Prepared Statements** (`prepare` + `execute`) ولا يتم دمج أي مدخلات مباشرة في نصوص SQL.
- **تشفير كلمات المرور:** استخدام `password_hash()` عند التسجيل و`password_verify()` عند تسجيل الدخول.
- **الحماية من XSS:** تمرير كل النصوص المعروضة في الواجهة عبر `TraceUI.escapeHtml()` في `frontend/js/ui.js`.
- **حماية الجلسات:** استخدام Cookies بخصائص `HttpOnly` و `SameSite=Lax` وتجديد معرف الجلسة `session_regenerate_id(true)` عند الدخول.
- **حماية رفع الصور:** فحص الحجم (3 MB)، التحقق من محتوى الصورة الفعلي عبر `getimagesize()`، قبول `JPG/PNG/WEBP` فقط، وتغيير الاسم عشوائياً عبر `random_bytes(8)`.
- **حماية الخصوصية:** إخفاء أرقام الهواتف والإيميلات تماماً في API العام وعدم إظهارها إلا لصاحب البلاغ أو لمقدّم الطلب بعد الموافقة (`approved`).
