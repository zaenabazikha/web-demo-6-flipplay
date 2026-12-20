<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    public function index(Request $request)
    {
       $query = Media::with('users');

        if ($request->filled('title')) {
            $query->where('title', 'like', '%' . $request->title . '%');
        }

        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }

        return MediaResource::collection($query->paginate(10));
    }

    public function show(Media $media)
    {
        return new MediaResource($media->load('users'));
    }

    public function store(StoreMediaRequest $request)
    {
        $data = $request->validated();
        unset($data['thumbnail']);

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail_path'] = $this->storeThumbnail($request);
        }

        $media = Media::create($data);

        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    public function update(StoreMediaRequest $request, Media $media)
    {
        $data = $request->validated();
        unset($data['thumbnail']);

        if ($request->hasFile('thumbnail')) {
            $this->deleteThumbnail($media);
            $data['thumbnail_path'] = $this->storeThumbnail($request);
        }

        $media->update($data);

        return new MediaResource($media);
    }

    public function destroy(Media $media)
    {
        $this->deleteThumbnail($media);
        $media->delete();

        return response()->json(['message' => 'Media berhasil dihapus']);
    }

    private function storeThumbnail(StoreMediaRequest $request): string
    {
        return $request->file('thumbnail')->store('thumbnails', 'public');
    }

    private function deleteThumbnail(Media $media): void
    {
        if ($media->isExternalThumbnail()) {
            return;
        }

        $path = $media->normalizedThumbnailPath();
        if ($path !== null && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
