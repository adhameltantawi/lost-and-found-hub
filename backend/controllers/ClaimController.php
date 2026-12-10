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

        if ($itemId <= 0) {
            jsonError('Invalid item ID.', 400);
        }
        if (strlen($message) < 8) {
            jsonError('Please provide enough detail to verify ownership (at least 8 characters).', 422);
        }
        if (strlen($contactInfo) < 5) {
            jsonError('Please provide your phone number or email so the poster can reach you.', 422);
        }

        $item = ItemModel::findById($pdo, $itemId);
        if ($item === null) {
            jsonError('Item report not found.', 404);
        }

        if ($item['status'] !== 'open') {
            jsonError('This item has already been marked as returned.', 400);
        }

        if ((int) $item['user_id'] === $user['id']) {
            jsonError('You cannot submit a claim on your own report.', 400);
        }

        if (ClaimModel::hasActiveClaim($pdo, $itemId, $user['id'])) {
            jsonError('You have already submitted an active claim for this item.', 409);
        }

        $claimId = ClaimModel::create($pdo, $itemId, $user['id'], $message, $contactInfo);

        jsonSuccess(
            ['claim_id' => $claimId],
            'Claim submitted. The poster will review your verification details.',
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
            jsonError('Invalid claim ID or decision.', 400);
        }

        $claim = ClaimModel::findById($pdo, $claimId);
        if ($claim === null) {
            jsonError('Claim not found.', 404);
        }

        if ((int) $claim['item_owner_id'] !== $user['id']) {
            jsonError('Only the item poster can approve or reject claims.', 403);
        }

        ClaimModel::updateStatus($pdo, $claimId, $decision);

        $msg = $decision === 'approved'
            ? 'Claim approved! Contact details are now unlocked for both sides.'
            : 'Claim rejected.';

        jsonSuccess(['claim_id' => $claimId, 'status' => $decision], $msg);
    }
}
