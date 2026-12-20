<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    public function register(RegisterRequest $request)
    {
        $user = User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => $request->password,
        ]);

        return response()->json([
            'message' => 'User registered successfully',
            'user'    => $user,
        ], 201);
    }

    public function login(LoginRequest $request)
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');
        $token = $guard->attempt($request->only('email', 'password'));

        if (! $token) {
            return response()->json([
                'message' => 'Invalid email or password',
            ], 401);
        }

        return response()->json([
            'message' => 'Login successfully',
            'user'    => auth('api')->user(),
            'token'   => $token,
        ]);
    }

    public function me()
    {
        return response()->json([
            'user' => auth('api')->user(),
        ], 200);
    }

    public function logout()
{
    /** @var \PHPOpenSourceSaver\JWTAuth\JWTGuard $guard */
    $guard = auth('api');
    $guard->logout();

    return response()->json(['message' => 'Successfully logged out']);
}
}
