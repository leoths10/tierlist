<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Item extends Model
{
    use HasFactory;

    protected $fillable = [
        'label',
        'image_path',
        'tier_id',
        'position',
    ];

    protected $appends = ['image_url'];

    public function tierList(): BelongsTo
    {
        return $this->belongsTo(TierList::class);
    }

    public function tier(): BelongsTo
    {
        return $this->belongsTo(Tier::class);
    }

    /**
     * URL relative volontairement : une URL absolue basée sur APP_URL casse
     * l'affichage dès que l'app est ouverte depuis un autre hôte que celui
     * configuré (IP du serveur, nom de domaine, tunnel…).
     */
    protected function imageUrl(): Attribute
    {
        return Attribute::get(
            fn (): ?string => $this->image_path
                ? '/storage/'.ltrim($this->image_path, '/')
                : null,
        );
    }
}
