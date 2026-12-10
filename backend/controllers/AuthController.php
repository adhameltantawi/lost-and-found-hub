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

        $errors = [];
        if (strlen($fullName) < 2) {
            $errors['full_name'] = 'Full name must be at least 2 characters.';
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Please enter a valid email address.';
        }
        if (strlen($phone) < 6) {
            $errors['phone'] = 'Please enter a valid phone number.';
        }
        if (strlen($password) < 6) {
            $errors['password'] = 'Password must be at least 6 characters.';
        }

        if (!empty($errors)) {
            jsonError('Please fix the highlighted fields.', 422, $errors);
        }

        if (UserModel::findByEmail($pdo, $email) !== null) {
            jsonError('An account with this email already exists.', 409);
        }

        // Securely hash the password using PHP's built-in bcrypt/argon2 algorithm
        $hash   = password_hash($password, PASSWORD_DEFAULT);
        $userId = UserModel::create($pdo, $fullName, $email, $phone, $hash);
        $user   = UserModel::findById($pdo, $userId);

        setCurrentUser($user);
        jsonSuccess(['user' => $user], 'Account created successfully.', 201);
    }

    public static function login(PDO $pdo): void
    {
        $data     = getRequestData();
        $email    = cleanString($data, 'email', 150);
        $password = (string) ($data['password'] ?? '');

        if ($email === '' || $password === '') {
            jsonError('Email and password are required.', 422);
        }

        $user = UserModel::findByEmail($pdo, $email);

        if ($user === null || !password_verify($password, $user['password_hash'])) {
            jsonError('Invalid email or password.', 401);
        }

        // Strip password hash before sending user info to frontend
        unset($user['password_hash']);
        setCurrentUser($user);

        jsonSuccess(['user' => $user], 'Signed in successfully.');
    }

    public static function logout(): void
    {
        clearCurrentUser();
        jsonSuccess([], 'Signed out successfully.');
    }
}
