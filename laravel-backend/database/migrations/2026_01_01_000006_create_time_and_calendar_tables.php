<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('time_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('employee', 120);
            $table->string('client', 160)->nullable();
            $table->string('project', 180)->nullable();
            $table->date('date');
            $table->string('start_time', 10)->nullable();
            $table->string('end_time', 10)->nullable();
            $table->decimal('hours', 8, 2);
            $table->boolean('billable')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['date', 'billable']);
        });

        Schema::create('calendar_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title', 180);
            $table->enum('type', ['Meeting', 'Appointment', 'Task Deadline', 'Employee Schedule', 'Other'])->default('Meeting');
            $table->date('date');
            $table->string('time', 10);
            $table->string('end_time', 10);
            $table->string('client', 160)->nullable();
            $table->string('employee', 120)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['date', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calendar_events');
        Schema::dropIfExists('time_entries');
    }
};
