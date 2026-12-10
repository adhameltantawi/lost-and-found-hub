<?php
/**
 * JSON Response & Request Body Helpers
 * Ensures every API endpoint returns a consistent JSON structure.
 */

declare(strict_types=1);

/**
 * Sends a standardized JSON success response and terminates execution.
 */
function jsonSuccess(array $data = [], string $message = 'OK', int $statusCode = 200): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Sends a standardized JSON error response and terminates execution.
 */
function jsonError(string $message, int $statusCode = 400, array $errors = []): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');

    $payload = [
        'success' => false,
        'message' => $message,
    ];

    if (!empty($errors)) {
        $payload['errors'] = $errors;
    }

    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Reads JSON payload from request body, falling back to $_POST for FormData requests.
 */
function getRequestData(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

    if (stripos($contentType, 'application/json') !== false) {
        $raw = file_get_contents('php://input');
        $decoded = json_decode($raw ?: '{}', true);
        return is_array($decoded) ? $decoded : [];
    }

    return $_POST;
}

/**
 * Simple helper to trim and read a string field safely.
 */
function cleanString(array $source, string $key, int $maxLength = 1000): string
{
    $value = trim((string) ($source[$key] ?? ''));
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $maxLength, 'UTF-8');
    }
    return substr($value, 0, $maxLength);
}
