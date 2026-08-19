<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Résout l'utilisateur si un token valide est fourni, sans jamais rejeter la requête.
 *
 * Utile pour les routes consultables par tous (tier list publique) mais qui doivent
 * reconnaître le propriétaire pour lui accorder l'accès et l'édition.
 */
class AuthenticateOptionally
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->bearerToken() && ($user = Auth::guard('sanctum')->user())) {
            Auth::setUser($user);
        }

        return $next($request);
    }
}
