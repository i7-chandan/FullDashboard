<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name', 120);
            $table->string('company', 160);
            $table->string('email', 160)->unique();
            $table->string('phone', 40)->nullable();
            $table->string('country', 80)->default('India');
            $table->string('service', 120)->default('Virtual Assistant');
            $table->string('assistant', 120)->default('Unassigned');
            $table->enum('currency', ['USD', 'INR', 'GBP', 'EUR'])->default('INR');
            $table->enum('status', ['Active', 'Inactive'])->default('Active');
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'country']);
        });

        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name', 120);
            $table->string('company', 160);
            $table->string('email', 160);
            $table->string('phone', 40)->nullable();
            $table->string('country', 80)->nullable();
            $table->string('source', 80)->default('Website');
            $table->enum('status', ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'])->default('New');
            $table->decimal('value', 12, 2)->default(0);
            $table->timestamps();

            $table->index(['status', 'source']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
        Schema::dropIfExists('clients');
    }
};
