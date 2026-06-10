<?php

namespace App\Http\Controllers;

use App\Models\Candidate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class CandidateController extends Controller
{
    /**
     * Display a listing of the candidates (public endpoint - no vote counts).
     */
    public function index()
    {
        $candidates = Candidate::orderBy('candidate_number', 'asc')->get();
        
        // Map photo to full URL if it exists
        $candidates->map(function ($candidate) {
            if ($candidate->photo) {
                if (str_starts_with($candidate->photo, 'http')) {
                    // Already an external URL/placeholder
                    return $candidate;
                }
                $candidate->photo = asset('storage/' . $candidate->photo);
            }
            return $candidate;
        });

        return response()->json($candidates);
    }

    /**
     * Store a newly created candidate (Admin only).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'candidate_number' => 'required|integer|unique:candidates,candidate_number',
            'name' => 'required|string|max:255',
            'vision' => 'required|string',
            'mission' => 'required|string',
            'photo' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
        ]);

        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('candidates', 'public');
            $validated['photo'] = $path;
        }

        $candidate = Candidate::create($validated);

        if ($candidate->photo && !str_starts_with($candidate->photo, 'http')) {
            $candidate->photo = asset('storage/' . $candidate->photo);
        }

        return response()->json([
            'message' => 'Candidate created successfully',
            'candidate' => $candidate
        ], 210);
    }

    /**
     * Display the specified candidate.
     */
    public function show(Candidate $candidate)
    {
        if ($candidate->photo && !str_starts_with($candidate->photo, 'http')) {
            $candidate->photo = asset('storage/' . $candidate->photo);
        }
        return response()->json($candidate);
    }

    /**
     * Update the specified candidate (Admin only).
     */
    public function update(Request $request, Candidate $candidate)
    {
        $validated = $request->validate([
            'candidate_number' => [
                'required',
                'integer',
                Rule::unique('candidates')->ignore($candidate->id),
            ],
            'name' => 'required|string|max:255',
            'vision' => 'required|string',
            'mission' => 'required|string',
            'photo' => 'nullable', // Can be a new file or string url (if unchanged)
        ]);

        // Handle file upload if request has photo file
        if ($request->hasFile('photo')) {
            // Delete old photo if exists
            if ($candidate->photo && !str_starts_with($candidate->photo, 'http')) {
                Storage::disk('public')->delete($candidate->photo);
            }
            $path = $request->file('photo')->store('candidates', 'public');
            $validated['photo'] = $path;
        } else {
            // Keep old photo if not uploading new one
            unset($validated['photo']);
        }

        $candidate->update($validated);

        if ($candidate->photo && !str_starts_with($candidate->photo, 'http')) {
            $candidate->photo = asset('storage/' . $candidate->photo);
        }

        return response()->json([
            'message' => 'Candidate updated successfully',
            'candidate' => $candidate
        ]);
    }

    /**
     * Remove the specified candidate (Admin only).
     */
    public function destroy(Candidate $candidate)
    {
        // Delete candidate photo file if exists
        if ($candidate->photo && !str_starts_with($candidate->photo, 'http')) {
            Storage::disk('public')->delete($candidate->photo);
        }

        $candidate->delete();

        return response()->json([
            'message' => 'Candidate deleted successfully'
        ]);
    }
}
