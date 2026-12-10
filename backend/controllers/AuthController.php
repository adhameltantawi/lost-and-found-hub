<?php
/**
 * Auth Controller
 * Handles user registration, login, logout, and active session lookup.
 */

declare(strict_types=1);

class AuthController
{
    public static function me(): void
    {
        $user = getCurrentUser();
        jsonSuccess(['user' => $user]);
    }

    public static function register(PDO $pdo): void
    {
        $data     = getRequestData();
        $fullName = cleanString($data, 'full_name', 100);
        $email    = cleanString($data, 'email', 150);
        $phone    = cleanString($data, 'phone', 40);
        $password = (string) ($data['password'] ?? '');

        $nameLen = function_exists('mb_strlen') ? mb_strlen($fullName, 'UTF-8') : strlen($fullName);

        $errors = [];
        if ($nameLen < 2) {
            $errors['full_name'] = 'يرجى إدخال الاسم الكامل (حرفين على الأقل).';
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'يرجى إدخال بريد إلكتروني صحيح.';
        }
        if (strlen($phone) < 6) {
            $errors['phone'] = 'يرجى إدخال رقم هاتف صحيح.';
        }
        if (strlen($password) < 6) {
            $errors['password'] = 'يجب أن تكون كلمة المرور ٦ أحرف على الأقل.';
        }

        if (!empty($errors)) {
            jsonError('يرجى مراجعة الحقول المطلوبة بشكل صحيح.', 422, $errors);
        }

        if (UserModel::findByEmail($pdo, $email) !== null) {
            jsonError('يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل.', 409);
        }

        // Securely hash the password using PHP's built-in bcrypt/argon2 algorithm
        $hash   = password_hash($password, PASSWORD_DEFAULT);
        $userId = UserModel::create($pdo, $fullName, $email, $phone, $hash);
        $user   = UserModel::findById($pdo, $userId);

        setCurrentUser($user);
        jsonSuccess(['user' => $user], 'تم إنشاء الحساب بنجاح.', 201);
    }

    public static function login(PDO $pdo): void
    {
        $data     = getRequestData();
        $email    = cleanString($data, 'email', 150);
        $password = (string) ($data['password'] ?? '');

        if ($email === '' || $password === '') {
            jsonError('البريد الإلكتروني وكلمة المرور مطلوبان.', 422);
        }

        $user = UserModel::findByEmail($pdo, $email);

        if ($user === null || !password_verify($password, $user['password_hash'])) {
            jsonError('البريد الإلكتروني أو كلمة المرور غير صحيحة.', 401);
        }

        // Strip password hash before sending user info to frontend
        unset($user['password_hash']);
        setCurrentUser($user);

        jsonSuccess(['user' => $user], 'تم تسجيل الدخول بنجاح.');
    }

    public static function logout(): void
    {
        clearCurrentUser();
        jsonSuccess([], 'تم تسجيل الخروج بنجاح.');
    }
}
