<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_number', 60)->unique();
            $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->string('client', 160);
            $table->string('email', 160)->nullable();
            $table->date('date');
            $table->date('due_date');
            $table->enum('currency', ['USD', 'INR'])->default('USD');
            $table->string('service', 200);
            $table->decimal('quantity', 10, 2)->default(1);
            $table->decimal('rate', 12, 2)->default(0);
            $table->decimal('tax', 5, 2)->default(0);
            $table->decimal('total', 14, 2)->default(0);
            $table->enum('status', ['Draft', 'Pending', 'Paid', 'Overdue'])->default('Draft');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'due_date']);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->string('transaction_id', 60)->unique();
            $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->string('client', 160);
            $table->string('invoice_number', 60)->nullable();
            $table->date('date');
            $table->decimal('amount', 14, 2);
            $table->enum('currency', ['USD', 'INR'])->default('USD');
            $table->string('method', 60)->default('Bank Transfer');
            $table->enum('status', ['Pending', 'Completed', 'Failed', 'Refunded'])->default('Pending');
            $table->string('reference', 100)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'date']);
        });

        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->string('title', 180);
            $table->string('category', 80);
            $table->decimal('amount', 14, 2);
            $table->enum('currency', ['USD', 'INR'])->default('USD');
            $table->date('date');
            $table->string('method', 60)->default('Bank Transfer');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['category', 'date']);
        });

        Schema::create('payrolls', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->string('employee_name', 120);
            $table->string('month', 7);
            $table->string('salary_type', 40)->default('Monthly');
            $table->decimal('basic_salary', 14, 2);
            $table->decimal('bonus', 14, 2)->default(0);
            $table->decimal('deductions', 14, 2)->default(0);
            $table->decimal('net_salary', 14, 2);
            $table->enum('currency', ['USD', 'INR'])->default('INR');
            $table->date('payment_date')->nullable();
            $table->enum('status', ['Pending', 'Paid', 'Processing'])->default('Pending');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['month', 'status']);
        });

        Schema::create('salary_slips', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->string('employee_code', 60)->nullable();
            $table->string('employee_name', 120);
            $table->string('designation', 120)->nullable();
            $table->string('department', 100)->nullable();
            $table->string('month', 7);
            $table->unsignedInteger('working_days')->default(30);
            $table->unsignedInteger('paid_days')->default(30);
            $table->decimal('basic_salary', 14, 2)->default(0);
            $table->decimal('hra', 14, 2)->default(0);
            $table->decimal('allowances', 14, 2)->default(0);
            $table->decimal('bonus', 14, 2)->default(0);
            $table->decimal('deductions', 14, 2)->default(0);
            $table->decimal('tax', 14, 2)->default(0);
            $table->decimal('gross_salary', 14, 2)->default(0);
            $table->decimal('total_deductions', 14, 2)->default(0);
            $table->decimal('net_salary', 14, 2)->default(0);
            $table->date('payment_date')->nullable();
            $table->enum('currency', ['USD', 'INR'])->default('INR');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salary_slips');
        Schema::dropIfExists('payrolls');
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('invoices');
    }
};
