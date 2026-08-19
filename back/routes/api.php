<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ItemController;
use App\Http\Controllers\TierController;
use App\Http\Controllers\TierListController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Consultation d'une tier list : ouverte si elle est publique, et le propriétaire
// est reconnu via son token quand il en fournit un (la policy tranche).
Route::middleware('auth.optional')->get('/tier-lists/{tierList}', [TierListController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::get('/tier-lists', [TierListController::class, 'index']);
    Route::post('/tier-lists', [TierListController::class, 'store']);
    Route::patch('/tier-lists/{tierList}', [TierListController::class, 'update']);
    Route::delete('/tier-lists/{tierList}', [TierListController::class, 'destroy']);

    Route::prefix('/tier-lists/{tierList}')->group(function () {
        Route::post('/tiers', [TierController::class, 'store']);
        Route::patch('/tiers/reorder', [TierController::class, 'reorder']);
        Route::patch('/tiers/{tier}', [TierController::class, 'update']);
        Route::delete('/tiers/{tier}', [TierController::class, 'destroy']);

        Route::post('/items', [ItemController::class, 'store']);
        Route::patch('/items/reorder', [ItemController::class, 'reorder']);
        Route::post('/items/{item}', [ItemController::class, 'update']); // POST pour multipart
        Route::delete('/items/{item}', [ItemController::class, 'destroy']);
    });
});
