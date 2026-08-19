<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\TierList;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ItemController extends Controller
{
    public function store(Request $request, TierList $tierList): JsonResponse
    {
        $this->authorize('update', $tierList);

        $data = $request->validate([
            'label' => ['required', 'string', 'max:80'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,gif,webp', 'max:4096'],
        ]);

        $item = $tierList->items()->create([
            'label' => $data['label'],
            'tier_id' => null,
            'position' => (int) $tierList->items()->whereNull('tier_id')->max('position') + 1,
            'image_path' => $request->hasFile('image')
                ? $request->file('image')->store("tierlists/{$tierList->id}", 'public')
                : null,
        ]);

        return response()->json(['data' => $item], 201);
    }

    public function update(Request $request, TierList $tierList, Item $item): JsonResponse
    {
        $this->authorize('update', $tierList);
        abort_unless($item->tier_list_id === $tierList->id, 404);

        $data = $request->validate([
            'label' => ['sometimes', 'string', 'max:80'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,gif,webp', 'max:4096'],
        ]);

        if ($request->hasFile('image')) {
            if ($item->image_path) {
                Storage::disk('public')->delete($item->image_path);
            }
            $data['image_path'] = $request->file('image')->store("tierlists/{$tierList->id}", 'public');
        }

        $item->update($data);

        return response()->json(['data' => $item]);
    }

    public function destroy(Request $request, TierList $tierList, Item $item): JsonResponse
    {
        $this->authorize('update', $tierList);
        abort_unless($item->tier_list_id === $tierList->id, 404);

        if ($item->image_path) {
            Storage::disk('public')->delete($item->image_path);
        }

        $item->delete();

        return response()->json(['message' => 'Item supprimé.']);
    }

    /**
     * Applique un placement complet après drag & drop.
     *
     * Payload : ['placements' => [['tier_id' => 3|null, 'item_ids' => [5, 2, 9]], ...]]
     * Chaque groupe donne l'ordre final des items d'un rang (ou du pool si tier_id vaut null).
     */
    public function reorder(Request $request, TierList $tierList): JsonResponse
    {
        $this->authorize('update', $tierList);

        $data = $request->validate([
            'placements' => ['required', 'array'],
            'placements.*.tier_id' => ['nullable', 'integer'],
            'placements.*.item_ids' => ['present', 'array'],
            'placements.*.item_ids.*' => ['integer'],
        ]);

        $ownedTiers = $tierList->tiers()->pluck('id')->all();
        $ownedItems = $tierList->items()->pluck('id')->all();

        foreach ($data['placements'] as $group) {
            abort_if(
                $group['tier_id'] !== null && ! in_array($group['tier_id'], $ownedTiers, true),
                422,
                'Rang inconnu.',
            );
            abort_if(array_diff($group['item_ids'], $ownedItems) !== [], 422, 'Item inconnu.');
        }

        DB::transaction(function () use ($data, $tierList) {
            foreach ($data['placements'] as $group) {
                foreach ($group['item_ids'] as $position => $itemId) {
                    $tierList->items()->whereKey($itemId)->update([
                        'tier_id' => $group['tier_id'],
                        'position' => $position,
                    ]);
                }
            }
        });

        $tierList->touch();

        return response()->json(['data' => $tierList->items()->get()]);
    }
}
