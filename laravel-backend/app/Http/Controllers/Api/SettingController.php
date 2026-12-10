<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BusinessSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    private const DEFAULTS = [
        'businessName' => 'VirtualEases',
        'businessEmail' => 'admin@virtualeases.com',
        'businessPhone' => '+91 9876543210',
        'businessAddress' => 'Mumbai, India',
        'website' => 'https://virtualeases.com',
        'gstTaxNumber' => '',
        'defaultCurrency' => 'USD',
        'taxRate' => '18',
        'invoicePrefix' => 'INV-',
        'paymentTerms' => 'Net 15 Days',
        'logoUrl' => '',
        'emailNotifications' => 'true',
        'taskReminders' => 'true',
        'invoiceAlerts' => 'true',
        'attendanceAlerts' => 'true',
    ];

    public function index(): JsonResponse
    {
        $stored = BusinessSetting::pluck('value', 'key')->toArray();

        return response()->json([
            'success' => true,
            'settings' => array_merge(self::DEFAULTS, $stored),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'businessName' => ['sometimes', 'string', 'max:160'],
            'businessEmail' => ['sometimes', 'nullable', 'email', 'max:160'],
            'businessPhone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'businessAddress' => ['sometimes', 'nullable', 'string', 'max:255'],
            'website' => ['sometimes', 'nullable', 'url', 'max:255'],
            'gstTaxNumber' => ['sometimes', 'nullable', 'string', 'max:80'],
            'defaultCurrency' => ['sometimes', 'in:USD,INR,GBP,EUR'],
            'taxRate' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'invoicePrefix' => ['sometimes', 'string', 'max:20'],
            'paymentTerms' => ['sometimes', 'string', 'max:60'],
            'logoUrl' => ['sometimes', 'nullable', 'url', 'max:500'],
            'emailNotifications' => ['sometimes', 'boolean'],
            'taskReminders' => ['sometimes', 'boolean'],
            'invoiceAlerts' => ['sometimes', 'boolean'],
            'attendanceAlerts' => ['sometimes', 'boolean'],
        ]);

        foreach ($validated as $key => $value) {
            BusinessSetting::updateOrCreate(
                ['key' => $key],
                ['value' => is_bool($value) ? ($value ? 'true' : 'false') : (string) $value]
            );
        }

        $stored = BusinessSetting::pluck('value', 'key')->toArray();

        return response()->json([
            'success' => true,
            'settings' => array_merge(self::DEFAULTS, $stored),
        ]);
    }

    public function reset(): JsonResponse
    {
        BusinessSetting::query()->delete();

        return response()->json([
            'success' => true,
            'settings' => self::DEFAULTS,
        ]);
    }
}
