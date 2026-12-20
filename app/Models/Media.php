<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class Media extends Model
{
    public const HIGH_ENERGY_GENRES = ['action', 'adventure', 'sports', 'supernatural', 'mecha', 'martial arts'];
    public const MELANCHOLY_GENRES  = ['drama', 'romance', 'slice of life', 'psychological', 'tragedy'];
    public const BINGE_MAX_UNITS    = 24;

    protected $fillable = [
        'title',
        'category',
        'genres',
        'rating',
        'synopsis',
        'unit_count',
        'thumbnail_path',
    ];

    protected $casts = [
        'genres' => 'array',
        'rating' => 'float',
    ];

    protected function unitLabel(): Attribute
    {
        return Attribute::make(get: fn () => match ($this->category) {
            'Anime', 'Drama' => 'episodes',
            'Manga', 'Novel' => 'chapters',
            default          => 'units',
        });
    }

    protected function actionLabel(): Attribute
    {
        return Attribute::make(get: fn () => match ($this->category) {
            'Anime', 'Drama' => 'Watch',
            'Manga', 'Novel' => 'Read',
            default          => 'Consume',
        });
    }

    public function normalizedThumbnailPath(): ?string
    {
        if (blank($this->thumbnail_path)) {
            return null;
        }

        $path = trim(str_replace('\\', '/', $this->thumbnail_path));

        if (preg_match('#^(https?://|data:)#i', $path)) {
            return $path;
        }

        $path = ltrim($path, '/');

        if (str_starts_with($path, 'public/')) {
            $path = substr($path, strlen('public/'));
        }

        if (str_starts_with($path, 'storage/')) {
            $path = substr($path, strlen('storage/'));
        }

        return $path !== '' ? $path : null;
    }

    public function isExternalThumbnail(): bool
    {
        $path = $this->normalizedThumbnailPath();

        return $path !== null && preg_match('#^(https?://|data:)#i', $path) === 1;
    }

    public function users()
    {
        return $this->belongsToMany(User::class);
    }
}
