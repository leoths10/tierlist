<?php

namespace App\Policies;

use App\Models\TierList;
use App\Models\User;

class TierListPolicy
{
    public function view(?User $user, TierList $tierList): bool
    {
        return $tierList->is_public || ($user !== null && $user->id === $tierList->user_id);
    }

    public function update(User $user, TierList $tierList): bool
    {
        return $user->id === $tierList->user_id;
    }

    public function delete(User $user, TierList $tierList): bool
    {
        return $user->id === $tierList->user_id;
    }
}
