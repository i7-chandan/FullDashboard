<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->foreignId('employee_id')->nullable()->constrained('employees')->nullOnDelete();
            $table->string('name', 180);
            $table->string('category', 80);
            $table->string('client', 160)->nullable();
            $table->string('project', 180)->nullable();
            $table->string('file_name', 255);
            $table->string('file_type', 40)->default('File');
            $table->string('file_size', 40)->default('0 KB');
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->date('upload_date');
            $table->string('storage_path', 500)->nullable();
            $table->longText('data_url')->nullable();
            $table->timestamps();
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('title', 180);
            $table->text('message');
            $table->enum('type', ['Task', 'Project', 'Payment', 'Employee', 'Client', 'System'])->default('System');
            $table->boolean('read')->default(false);
            $table->timestamps();
        });

        Schema::create('support_tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->string('client', 160)->nullable();
            $table->string('subject', 200);
            $table->string('category', 80)->default('General Support');
            $table->enum('priority', ['Low', 'Medium', 'High', 'Urgent'])->default('Medium');
            $table->enum('status', ['Open', 'In Progress', 'Resolved', 'Closed'])->default('Open');
            $table->text('description');
            $table->timestamps();
        });

        Schema::create('ticket_replies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('support_tickets')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('author', 120)->default('Administrator');
            $table->text('message');
            $table->timestamps();
        });

        Schema::create('communications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('to_email', 160);
            $table->string('subject', 200);
            $table->text('message');
            $table->enum('folder', ['Inbox', 'Sent', 'Drafts'])->default('Sent');
            $table->boolean('read')->default(false);
            $table->timestamps();
        });

        Schema::create('goals_kpis', function (Blueprint $table) {
            $table->id();
            $table->string('title', 180);
            $table->string('category', 80)->default('Business Growth');
            $table->string('owner', 120)->nullable();
            $table->enum('period', ['Monthly', 'Quarterly', 'Yearly'])->default('Monthly');
            $table->decimal('target', 14, 2);
            $table->decimal('achieved', 14, 2)->default(0);
            $table->string('unit', 40)->default('Number');
            $table->enum('status', ['Not Started', 'In Progress', 'Completed'])->default('Not Started');
            $table->date('due_date')->nullable();
            $table->timestamps();
        });

        Schema::create('business_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->text('value')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_settings');
        Schema::dropIfExists('goals_kpis');
        Schema::dropIfExists('communications');
        Schema::dropIfExists('ticket_replies');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('documents');
    }
};
