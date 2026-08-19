<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tier extends Model
{
    use HasFactory;

    protected $fillable = [
        'label',
        'color',
        'position',
    ];

    public function tierList(): BelongsTo
    {
        return $this->belongsTo(TierList::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(Item::class)->orderBy('position');
    }
}
