<?php

namespace App\Http\Controllers;

use App\Models\TierList;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TierListController extends Controller
{
    /** Les tier lists de l'utilisateur connecté. */
    public function index(Request $request): JsonResponse
    {
        $lists = $request->user()->tierLists()
            ->withCount('items')
            ->latest('updated_at')
            ->get();

        return response()->json(['data' => $lists]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_public' => ['boolean'],
        ]);

        $tierList = DB::transaction(function () use ($request, $data) {
            $tierList = $request->user()->tierLists()->create($data);

            foreach (TierList::defaultTiers() as $position => $tier) {
                $tierList->tiers()->create([...$tier, 'position' => $position]);
            }

            return $tierList;
        });

        return response()->json(
            ['data' => $tierList->load(['tiers.items', 'items'])],
            201,
        );
    }

    /** Détail complet : rangs, items classés et pool. */
    public function show(Request $request, TierList $tierList): JsonResponse
    {
        $this->authorize('view', $tierList);

        $tierList->load(['tiers', 'items', 'user:id,name']);

        return response()->json([
            'data' => [
                ...$tierList->toArray(),
                'can_edit' => $request->user()?->id === $tierList->user_id,
            ],
        ]);
    }

    public function update(Request $request, TierList $tierList): JsonResponse
    {
        $this->authorize('update', $tierList);

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_public' => ['boolean'],
        ]);

        $tierList->update($data);

        return response()->json(['data' => $tierList]);
    }

    public function destroy(Request $request, TierList $tierList): JsonResponse
    {
        $this->authorize('delete', $tierList);

        $tierList->delete();

        return response()->json(['message' => 'Tier list supprimée.']);
    }
}
