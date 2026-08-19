<?php

namespace App\Http\Controllers;

use App\Models\Tier;
use App\Models\TierList;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TierController extends Controller
{
    public function store(Request $request, TierList $tierList): JsonResponse
    {
        $this->authorize('update', $tierList);

        $data = $request->validate([
            'label' => ['required', 'string', 'max:40'],
            'color' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ]);

        $tier = $tierList->tiers()->create([
            ...$data,
            'position' => (int) $tierList->tiers()->max('position') + 1,
        ]);

        return response()->json(['data' => $tier], 201);
    }

    public function update(Request $request, TierList $tierList, Tier $tier): JsonResponse
    {
        $this->authorize('update', $tierList);
        abort_unless($tier->tier_list_id === $tierList->id, 404);

        $data = $request->validate([
            'label' => ['sometimes', 'string', 'max:40'],
            'color' => ['sometimes', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ]);

        $tier->update($data);

        return response()->json(['data' => $tier]);
    }

    public function destroy(Request $request, TierList $tierList, Tier $tier): JsonResponse
    {
        $this->authorize('update', $tierList);
        abort_unless($tier->tier_list_id === $tierList->id, 404);

        // Les items du rang supprimé retournent dans le pool (tier_id -> null).
        $tier->delete();

        return response()->json(['message' => 'Rang supprimé.']);
    }

    /** Réordonne les rangs : ['ids' => [3, 1, 2]]. */
    public function reorder(Request $request, TierList $tierList): JsonResponse
    {
        $this->authorize('update', $tierList);

        $data = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer'],
        ]);

        $owned = $tierList->tiers()->pluck('id')->all();
        abort_if(array_diff($data['ids'], $owned) !== [], 422, 'Rang inconnu.');

        DB::transaction(function () use ($data, $tierList) {
            foreach ($data['ids'] as $position => $id) {
                $tierList->tiers()->whereKey($id)->update(['position' => $position]);
            }
        });

        return response()->json(['data' => $tierList->tiers()->get()]);
    }
}
