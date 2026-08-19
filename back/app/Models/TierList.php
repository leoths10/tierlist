<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class TierList extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'is_public',
    ];

    protected function casts(): array
    {
        return [
            'is_public' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $tierList) {
            $tierList->slug ??= Str::lower(Str::random(12));
        });
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function tiers(): HasMany
    {
        return $this->hasMany(Tier::class)->orderBy('position');
    }

    public function items(): HasMany
    {
        return $this->hasMany(Item::class)->orderBy('position');
    }

    /**
     * Les rangs créés par défaut à la création d'une tier list.
     *
     * @return list<array{label: string, color: string}>
     */
    public static function defaultTiers(): array
    {
        return [
            ['label' => 'S', 'color' => '#ff7f7f'],
            ['label' => 'A', 'color' => '#ffbf7f'],
            ['label' => 'B', 'color' => '#ffdf7f'],
            ['label' => 'C', 'color' => '#ffff7f'],
            ['label' => 'D', 'color' => '#bfff7f'],
        ];
    }
}
