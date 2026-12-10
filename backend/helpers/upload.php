<?php
/**
 * Safe Image Upload Helper
 * Validates size, real image headers, and file extension before saving to `backend/uploads/`.
 */

declare(strict_types=1);

/**
 * Handles an optional uploaded image from $_FILES.
 * Returns the generated safe filename (e.g., "item_a1b2c3d4.jpg") or null if no file was sent.
 */
function handleImageUpload(string $fieldName = 'image'): ?string
{
    if (!isset($_FILES[$fieldName]) || $_FILES[$fieldName]['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }

    $file = $_FILES[$fieldName];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        jsonError('فشل رفع الصورة. يرجى المحاولة بصورة أصغر حجماً.', 400);
    }

    // 1. Limit file size to 3 MB
    $maxBytes = 3 * 1024 * 1024;
    if ($file['size'] > $maxBytes) {
        jsonError('يجب ألا يتجاوز حجم الصورة ٣ ميجابايت.', 400);
    }

    // 2. Verify actual image bytes (not just filename extension)
    $imageInfo = @getimagesize($file['tmp_name']);
    if ($imageInfo === false) {
        jsonError('الملف المرفوع ليس صورة صالحة.', 400);
    }

    // 3. Map allowed image MIME types to safe extensions
    $allowedMimeTypes = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];

    $mime = $imageInfo['mime'] ?? '';
    if (!isset($allowedMimeTypes[$mime])) {
        jsonError('يُسمح فقط بصور JPG و PNG و WEBP.', 400);
    }

    $uploadDir = dirname(__DIR__) . '/uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    // 4. Generate an unpredictable filename so users cannot overwrite files or upload scripts
    $extension = $allowedMimeTypes[$mime];
    $safeName  = 'item_' . bin2hex(random_bytes(8)) . '.' . $extension;
    $target    = $uploadDir . '/' . $safeName;

    if (!move_uploaded_file($file['tmp_name'], $target)) {
        jsonError('تعذر حفظ الصورة على السيرفر.', 500);
    }

    return $safeName;
}
