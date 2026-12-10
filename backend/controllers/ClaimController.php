<?php
/**
 * Claim Controller
 * Handles ownership claim requests and owner approval/rejection workflow.
 */

declare(strict_types=1);

class ClaimController
{
    /**
     * Returns both incoming claims (on the user's items) and outgoing claims (sent by the user).
     */
    public static function index(PDO $pdo): void
    {
        $user = requireAuth();

        $incoming = ClaimModel::getIncomingForOwner($pdo, $user['id']);
        $outgoing = ClaimModel::getOutgoingForUser($pdo, $user['id']);

        jsonSuccess([
            'incoming' => $incoming,
            'outgoing' => $outgoing,
        ]);
    }

    public static function create(PDO $pdo): void
    {
        $user        = requireAuth();
        $data        = getRequestData();
        $itemId      = (int) ($data['item_id'] ?? 0);
        $message     = cleanString($data, 'message', 1000);
        $contactInfo = cleanString($data, 'contact_info', 150);

        $msgLen = function_exists('mb_strlen') ? mb_strlen($message, 'UTF-8') : strlen($message);

        if ($itemId <= 0) {
            jsonError('رقم البلاغ غير صالح.', 400);
        }
        if ($msgLen < 8) {
            jsonError('يرجى كتابة تفاصيل كافية لإثبات الملكية (٨ أحرف على الأقل).', 422);
        }
        if (strlen($contactInfo) < 5) {
            jsonError('يرجى إدخال وسيلة تواصل (رقم الهاتف أو البريد الإلكتروني).', 422);
        }

        $item = ItemModel::findById($pdo, $itemId);
        if ($item === null) {
            jsonError('لم يتم العثور على هذا البلاغ.', 404);
        }

        if ($item['status'] !== 'open') {
            jsonError('تم تسليم هذا الغرض وإغلاق البلاغ بالفعل.', 400);
        }

        if ((int) $item['user_id'] === $user['id']) {
            jsonError('لا يمكنك إرسال طلب إثبات ملكية على بلاغ قمت بنشره بنفسك.', 400);
        }

        if (ClaimModel::hasActiveClaim($pdo, $itemId, $user['id'])) {
            jsonError('لقد أرسلت طلباً قائماً بالفعل لهذا الغرض.', 409);
        }

        $claimId = ClaimModel::create($pdo, $itemId, $user['id'], $message, $contactInfo);

        jsonSuccess(
            ['claim_id' => $claimId],
            'تم إرسال طلب التحقق بنجاح، وبانتظار مراجعة صاحب البلاغ.',
            201
        );
    }

    public static function respond(PDO $pdo): void
    {
        $user     = requireAuth();
        $data     = getRequestData();
        $claimId  = (int) ($data['claim_id'] ?? 0);
        $decision = cleanString($data, 'decision', 20);

        if ($claimId <= 0 || !in_array($decision, ['approved', 'rejected'], true)) {
            jsonError('بيانات الطلب أو القرار غير صالحة.', 400);
        }

        $claim = ClaimModel::findById($pdo, $claimId);
        if ($claim === null) {
            jsonError('لم يتم العثور على طلب التحقق.', 404);
        }

        if ((int) $claim['item_owner_id'] !== $user['id']) {
            jsonError('فقط صاحب البلاغ يمكنه قبول أو رفض الطلبات الواردة عليه.', 403);
        }

        ClaimModel::updateStatus($pdo, $claimId, $decision);

        $msg = $decision === 'approved'
            ? 'تمت الموافقة على الطلب! أصبحت بيانات التواصل متاحة للطرفين الآن.'
            : 'تم رفض طلب التحقق.';

        jsonSuccess(['claim_id' => $claimId, 'status' => $decision], $msg);
    }
}
