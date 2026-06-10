<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\CandidateController;
use App\Http\Controllers\VoterController;
use App\Http\Controllers\AdminController;

/*
|--------------------------------------------------------------------------
| Public Routes (Voter Portal)
|--------------------------------------------------------------------------
*/
Route::get('/candidates', [CandidateController::class, 'index']);
Route::post('/voter/validate', [VoterController::class, 'validateToken']);
Route::post('/voter/vote', [VoterController::class, 'castVote']);

/*
|--------------------------------------------------------------------------
| Admin Auth Routes
|--------------------------------------------------------------------------
*/
Route::post('/admin/login', [AdminController::class, 'login']);

/*
|--------------------------------------------------------------------------
| Protected Admin Routes (Sanctum)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/admin/logout', [AdminController::class, 'logout']);
    Route::get('/admin/dashboard', [AdminController::class, 'getDashboardStats']);
    Route::post('/admin/tokens/generate', [AdminController::class, 'generateTokens']);
    Route::post('/admin/reset', [AdminController::class, 'resetElection']);
    
    // CRUD Candidates
    Route::apiResource('admin/candidates', CandidateController::class)->except(['index']);
});

