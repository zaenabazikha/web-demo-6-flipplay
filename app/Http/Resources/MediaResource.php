<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'             => $this->id,
            'title'          => $this->title,
            'category'       => $this->category,
            'genres'         => $this->genres,
            'rating'         => $this->rating,
            'synopsis'       => $this->synopsis,
            'length'         => $this->unit_count . ' ' . $this->unit_label,
            'action_label'   => $this->action_label,
            'thumbnail_path' => $this->thumbnail_path,
            'thumbnail_url'  => $this->resolveThumbnailUrl($request),
            'users'          => UserResource::collection($this->whenLoaded('users')),
        ];
    }

    private function resolveThumbnailUrl(Request $request): ?string
    {
        $path = $this->normalizedThumbnailPath();

        if ($path === null) {
            return null;
        }

        if ($this->isExternalThumbnail()) {
            return $path;
        }

        $relativeUrl = 'storage/' . $path;

        if ($request->getHost() !== '') {
            return $request->getSchemeAndHttpHost() . '/' . $relativeUrl;
        }

        return Storage::disk('public')->url($path);
    }
}
