<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\VoterToken;
use App\Models\Candidate;
use App\Models\Vote;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    /**
     * Admin login.
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();

        // Check password and verify admin role/user
        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Email atau password salah.'
            ], 401);
        }

        // Generate Sanctum access token
        $token = $user->createToken('admin-token')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email
            ]
        ]);
    }

    /**
     * Admin logout.
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout berhasil.'
        ]);
    }

    /**
     * Get dashboard stats and charts.
     */
    public function getDashboardStats()
    {
        $totalCandidates = Candidate::count();
        $totalTokens = VoterToken::count();
        $usedTokens = VoterToken::where('is_used', true)->count();
        
        $turnoutRate = $totalTokens > 0 ? round(($usedTokens / $totalTokens) * 100, 1) : 0;

        // Fetch candidates with their actual vote counts
        $candidates = Candidate::orderBy('candidate_number', 'asc')->get();
        $results = $candidates->map(function ($candidate) {
            $votes = Vote::where('candidate_id', $candidate->id)->count();
            if ($candidate->photo && !str_starts_with($candidate->photo, 'http')) {
                $photo = asset('storage/' . $candidate->photo);
            } else {
                $photo = $candidate->photo;
            }
            return [
                'id' => $candidate->id,
                'candidate_number' => $candidate->candidate_number,
                'name' => $candidate->name,
                'photo' => $photo,
                'votes_count' => $votes,
            ];
        });

        // Fetch participation breakdown by class (Class Turnout)
        // Group voter tokens by class to see total and used tokens per class
        $classStats = VoterToken::select('class', 
            DB::raw('count(*) as total'), 
            DB::raw('sum(case when is_used = 1 then 1 else 0 end) as voted')
        )
        ->groupBy('class')
        ->orderBy('class', 'asc')
        ->get();

        // Fetch token list for management
        $tokens = VoterToken::orderBy('created_at', 'desc')->get();

        return response()->json([
            'summary' => [
                'total_candidates' => $totalCandidates,
                'total_voters' => $totalTokens,
                'votes_cast' => $usedTokens,
                'turnout_percentage' => $turnoutRate,
            ],
            'results' => $results,
            'class_turnout' => $classStats,
            'tokens' => $tokens,
        ]);
    }

    /**
     * Generate unique voter tokens.
     */
    public function generateTokens(Request $request)
    {
        $request->validate([
            'class' => 'required|string|max:50',
            'qty' => 'required|integer|min:1|max:500',
        ]);

        $class = strtoupper($request->class);
        $qty = $request->qty;
        $generated = [];

        for ($i = 0; $i < $qty; $i++) {
            // Generate a random unique token
            do {
                $randomStr = strtoupper(Str::random(6));
                $tokenString = "OSIS-{$class}-{$randomStr}";
            } while (VoterToken::where('token', $tokenString)->exists());

            $token = VoterToken::create([
                'token' => $tokenString,
                'class' => $class,
                'is_used' => false,
            ]);

            $generated[] = $token;
        }

        return response()->json([
            'message' => "Berhasil menghasilkan {$qty} token untuk kelas {$class}.",
            'tokens' => $generated
        ], 210);
    }

    /**
     * Reset the entire election data.
     */
    public function resetElection(Request $request)
    {
        $request->validate([
            'action' => 'required|string|in:reset_votes,delete_all',
        ]);

        if ($request->action === 'reset_votes') {
            // Delete all votes, set all tokens as unused
            DB::transaction(function () {
                Vote::truncate();
                VoterToken::query()->update([
                    'is_used' => false,
                    'voted_at' => null,
                ]);
            });

            return response()->json([
                'message' => 'Data pemilihan berhasil direset. Semua suara dihapus dan token dapat digunakan kembali.'
            ]);
        } else if ($request->action === 'delete_all') {
            // Delete all votes and delete all tokens
            DB::transaction(function () {
                Vote::truncate();
                VoterToken::truncate();
            });

            return response()->json([
                'message' => 'Semua data pemilihan (suara & token) berhasil dihapus secara permanen.'
            ]);
        }

        return response()->json([
            'message' => 'Aksi reset tidak valid.'
        ], 400);
    }
}
