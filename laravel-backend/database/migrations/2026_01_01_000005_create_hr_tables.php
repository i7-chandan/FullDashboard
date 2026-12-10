<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->string('employee_code', 40)->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name', 120);
            $table->string('email', 160)->unique();
            $table->string('phone', 40)->nullable();
            $table->string('role', 120);
            $table->string('department', 100)->default('Operations');
            $table->enum('employment_type', ['Full-time', 'Part-time', 'Freelancer', 'Contract'])->default('Full-time');
            $table->enum('payment_type', ['Hourly', 'Monthly'])->default('Hourly');
            $table->enum('currency', ['USD', 'INR'])->default('USD');
            $table->decimal('pay_rate', 12, 2)->default(0);
            $table->date('start_date')->nullable();
            $table->enum('status', ['Active', 'Inactive'])->default('Active');
            $table->timestamps();

            $table->index(['status', 'department']);
        });

        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->date('date');
            $table->enum('status', ['Present', 'Absent', 'Half Day'])->default('Present');
            $table->string('check_in', 10)->nullable();
            $table->string('check_out', 10)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['employee_id', 'date']);
        });

        Schema::create('leave_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->string('leave_type', 80);
            $table->date('start_date');
            $table->date('end_date');
            $table->text('reason')->nullable();
            $table->enum('status', ['Pending', 'Approved', 'Rejected'])->default('Pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['employee_id', 'status']);
        });

        Schema::create('performance_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->date('review_date');
            $table->enum('period', ['Monthly', 'Quarterly', 'Annual'])->default('Monthly');
            $table->unsignedTinyInteger('productivity')->default(0);
            $table->unsignedTinyInteger('quality')->default(0);
            $table->unsignedTinyInteger('attendance')->default(0);
            $table->unsignedTinyInteger('communication')->default(0);
            $table->text('goals')->nullable();
            $table->text('feedback')->nullable();
            $table->enum('status', ['In Progress', 'Completed'])->default('In Progress');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('performance_reviews');
        Schema::dropIfExists('leave_requests');
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('employees');
    }
};
