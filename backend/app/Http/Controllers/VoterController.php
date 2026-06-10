<?php

namespace App\Http\Controllers;

use App\Models\VoterToken;
use App\Models\Candidate;
use App\Models\Vote;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VoterController extends Controller
{
    /**
     * Validate voter token before allowing entry.
     */
    public function validateToken(Request $request)
    {
        $request->validate([
            'token' => 'required|string',
        ]);

        $token = VoterToken::where('token', strtoupper($request->token))->first();

        if (!$token) {
            return response()->json([
                'valid' => false,
                'message' => 'Token tidak valid. Silakan periksa kembali kode Anda.'
            ], 404);
        }

        if ($token->is_used) {
            return response()->json([
                'valid' => false,
                'message' => 'Token ini sudah digunakan untuk memilih.'
            ], 400);
        }

        return response()->json([
            'valid' => true,
            'token' => [
                'token' => $token->token,
                'class' => $token->class,
            ]
        ]);
    }

    /**
     * Cast vote anonymously.
     */
    public function castVote(Request $request)
    {
        $request->validate([
            'token' => 'required|string',
            'candidate_id' => 'required|integer|exists:candidates,id',
        ]);

        $voterToken = VoterToken::where('token', strtoupper($request->token))->first();

        if (!$voterToken) {
            return response()->json([
                'message' => 'Token tidak valid.'
            ], 404);
        }

        if ($voterToken->is_used) {
            return response()->json([
                'message' => 'Token ini sudah digunakan untuk memilih.'
            ], 400);
        }

        // Run database transaction to ensure token burn and vote record are atomic
        DB::beginTransaction();

        try {
            // 1. Mark token as used
            $voterToken->update([
                'is_used' => true,
                'voted_at' => now(),
            ]);

            // 2. Create anonymous vote record, saving the class for statistical breakdown
            Vote::create([
                'candidate_id' => $request->candidate_id,
                'class' => $voterToken->class,
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Suara Anda berhasil direkam. Terima kasih telah berpartisipasi!'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat menyimpan suara Anda.',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
