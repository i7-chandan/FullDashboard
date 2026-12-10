<?php

namespace Database\Seeders;

use App\Models\BusinessSetting;
use App\Models\Client;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\GoalKpi;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Notification;
use App\Models\Payment;
use App\Models\Project;
use App\Models\Role;
use App\Models\SupportTicket;
use App\Models\Task;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $allModules = [
            'Dashboard', 'Clients', 'Leads', 'Projects', 'Tasks',
            'Employees', 'Attendance', 'Performance', 'Employee Portal', 'Client Portal',
            'Time Tracking', 'Calendar', 'Invoices', 'Payments', 'Revenue Analytics',
            'Expenses', 'Profit & Loss', 'Payroll', 'Documents', 'Reports',
            'Roles & Permissions', 'Users', 'Notifications', 'Support Tickets', 'Communication',
            'Project Kanban', 'Goals & KPI', 'Salary Slip Generator', 'Settings',
        ];

        $roles = [
            [
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'description' => 'Complete access to all business operations, users, and security controls',
                'permissions' => $allModules,
                'is_system' => true,
            ],
            [
                'name' => 'Admin',
                'slug' => 'admin',
                'description' => 'Operational administration across clients, projects, HR, and billing',
                'permissions' => array_values(array_diff($allModules, ['Roles & Permissions'])),
                'is_system' => true,
            ],
            [
                'name' => 'Manager',
                'slug' => 'manager',
                'description' => 'Manages clients, projects, tasks, team schedules, and reporting',
                'permissions' => [
                    'Dashboard', 'Clients', 'Leads', 'Projects', 'Tasks', 'Project Kanban',
                    'Employees', 'Attendance', 'Performance', 'Time Tracking', 'Calendar',
                    'Reports', 'Goals & KPI', 'Notifications', 'Communication', 'Support Tickets',
                ],
                'is_system' => true,
            ],
            [
                'name' => 'Employee',
                'slug' => 'employee',
                'description' => 'Virtual assistant and delivery staff workspace',
                'permissions' => [
                    'Dashboard', 'Employee Portal', 'Tasks', 'Project Kanban',
                    'Time Tracking', 'Calendar', 'Documents', 'Notifications', 'Communication',
                ],
                'is_system' => true,
            ],
            [
                'name' => 'Client',
                'slug' => 'client',
                'description' => 'External client portal for project visibility, invoices, and support',
                'permissions' => ['Client Portal', 'Projects', 'Invoices', 'Support Tickets', 'Notifications'],
                'is_system' => true,
            ],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(['slug' => $role['slug']], $role);
        }

        if (Client::count() === 0) {
            $client1 = Client::create([
                'name' => 'Olivia Carter',
                'company' => 'Northstar Retail Group',
                'email' => 'olivia@northstarretail.example',
                'phone' => '+1 415 555 0142',
                'country' => 'United States',
                'service' => 'Executive Virtual Assistance',
                'assistant' => 'Aarav Mehta',
                'currency' => 'USD',
                'status' => 'Active',
            ]);

            $client2 = Client::create([
                'name' => 'Daniel Mercer',
                'company' => 'Meridian FinTech Ltd',
                'email' => 'daniel@meridianfintech.example',
                'phone' => '+44 20 7946 0812',
                'country' => 'United Kingdom',
                'service' => 'Bookkeeping & Operations',
                'assistant' => 'Priya Nair',
                'currency' => 'USD',
                'status' => 'Active',
            ]);

            Employee::create([
                'employee_code' => 'VE-101',
                'name' => 'Aarav Mehta',
                'email' => 'aarav.mehta@virtualeases.example',
                'phone' => '+91 98201 11223',
                'role' => 'Senior Virtual Assistant',
                'department' => 'Client Operations',
                'employment_type' => 'Full-time',
                'payment_type' => 'Monthly',
                'currency' => 'INR',
                'pay_rate' => 58000,
                'start_date' => now()->subMonths(14)->toDateString(),
                'status' => 'Active',
            ]);

            Employee::create([
                'employee_code' => 'VE-102',
                'name' => 'Priya Nair',
                'email' => 'priya.nair@virtualeases.example',
                'phone' => '+91 98201 44556',
                'role' => 'Financial Operations Specialist',
                'department' => 'Finance',
                'employment_type' => 'Full-time',
                'payment_type' => 'Monthly',
                'currency' => 'INR',
                'pay_rate' => 64000,
                'start_date' => now()->subMonths(9)->toDateString(),
                'status' => 'Active',
            ]);

            $project1 = Project::create([
                'name' => 'Q4 Executive Inbox & Calendar Management',
                'client_id' => $client1->id,
                'client' => $client1->company,
                'description' => 'Executive calendar optimization and investor coordination.',
                'start_date' => now()->subDays(25)->toDateString(),
                'deadline' => now()->addDays(20)->toDateString(),
                'budget' => 3600,
                'status' => 'In Progress',
                'progress' => 68,
            ]);

            Project::create([
                'name' => 'Monthly AP/AR Reconciliation Suite',
                'client_id' => $client2->id,
                'client' => $client2->company,
                'description' => 'Automated monthly invoicing and ledger reconciliation.',
                'start_date' => now()->subDays(18)->toDateString(),
                'deadline' => now()->addDays(12)->toDateString(),
                'budget' => 2800,
                'status' => 'In Progress',
                'progress' => 45,
            ]);

            Task::create([
                'title' => 'Finalize weekly executive briefing deck',
                'project_id' => $project1->id,
                'client_id' => $client1->id,
                'client' => $client1->company,
                'assigned_to' => 'Aarav Mehta',
                'due_date' => now()->addDays(3)->toDateString(),
                'priority' => 'High',
                'status' => 'In Progress',
                'description' => 'Compile Q4 metrics and investor meeting notes.',
            ]);

            Lead::create([
                'name' => 'Hannah Kim',
                'company' => 'Cobalt Health',
                'email' => 'hannah@cobalthealth.example',
                'phone' => '+1 646 555 0198',
                'country' => 'United States',
                'source' => 'LinkedIn',
                'value' => 4200,
                'status' => 'Proposal',
            ]);

            Invoice::create([
                'invoice_number' => 'INV-1001',
                'client_id' => $client1->id,
                'client' => $client1->company,
                'email' => $client1->email,
                'date' => now()->subDays(10)->toDateString(),
                'due_date' => now()->addDays(5)->toDateString(),
                'currency' => 'USD',
                'service' => 'Executive Virtual Assistance Retainer',
                'quantity' => 1,
                'rate' => 3600,
                'tax' => 0,
                'total' => 3600,
                'status' => 'Paid',
            ]);

            Payment::create([
                'transaction_id' => 'TXN-1001',
                'client_id' => $client1->id,
                'client' => $client1->company,
                'invoice_number' => 'INV-1001',
                'date' => now()->subDays(8)->toDateString(),
                'amount' => 3600,
                'currency' => 'USD',
                'method' => 'Stripe',
                'status' => 'Completed',
                'reference' => 'ch_virtualeases_1001',
            ]);

            Expense::create([
                'title' => 'Cloud Collaboration Licenses',
                'category' => 'Software',
                'amount' => 420,
                'currency' => 'USD',
                'date' => now()->subDays(6)->toDateString(),
                'method' => 'Corporate Card',
            ]);

            GoalKpi::create([
                'title' => 'Monthly Recurring Retainer Revenue',
                'category' => 'Revenue',
                'owner' => 'Operations Leadership',
                'period' => 'Monthly',
                'target' => 25000,
                'achieved' => 18400,
                'unit' => 'USD',
                'status' => 'In Progress',
                'due_date' => now()->endOfMonth()->toDateString(),
            ]);

            SupportTicket::create([
                'client_id' => $client1->id,
                'client' => $client1->company,
                'subject' => 'Calendar timezone sync for London board trip',
                'category' => 'Operations Support',
                'priority' => 'High',
                'status' => 'Open',
                'description' => 'Please adjust executive travel holds for GMT next week.',
            ]);

            Notification::create([
                'title' => 'VirtualEases Workspace Initialized',
                'message' => 'Database migrations and role-based access controls are active.',
                'type' => 'System',
                'read' => false,
            ]);

            BusinessSetting::updateOrCreate(['key' => 'businessName'], ['value' => 'VirtualEases']);
        }
    }
}
