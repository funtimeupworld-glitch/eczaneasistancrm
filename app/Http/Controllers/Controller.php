<?php

namespace App\Http\Controllers;

// --- YENİ EKLENEN IMPORTLAR ---
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Routing\Controller as BaseController;
// --- BİTİŞ ---

abstract class Controller extends BaseController
{
    // --- YENİ EKLENEN SATIRLAR ---
    use AuthorizesRequests, ValidatesRequests;
    // --- BİTİŞ ---
}