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
use App\Models\ProjectTemplate;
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
                'employee_code' => 'FHS-EMP-001',
                'name' => 'Aarav Mehta',
                'email' => 'aarav.mehta@fhs.example',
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
                'employee_code' => 'FHS-EMP-002',
                'name' => 'Priya Nair',
                'email' => 'priya.nair@fhs.example',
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
                'reference' => 'ch_fhs_1001',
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
                'title' => 'FHS Workspace Initialized',
                'message' => 'Database migrations and role-based access controls are active.',
                'type' => 'System',
                'read' => false,
            ]);

            BusinessSetting::updateOrCreate(['key' => 'businessName'], ['value' => 'FHS']);
        }

        if (ProjectTemplate::count() === 0) {
            $templates = [
                [
                    'name' => 'Client Onboarding & Setup',
                    'category' => 'Operations',
                    'description' => 'Standard 14-day onboarding workflow covering kickoff discovery, secure credential handoff, SOP setup, and go-live sign-off.',
                    'default_budget' => 1500,
                    'estimated_days' => 14,
                    'is_system' => true,
                    'milestones' => [
                        ['title' => 'Kickoff & Access Complete', 'day_offset' => 3, 'description' => 'Discovery call wrapped and shared credentials verified.'],
                        ['title' => 'Workspace & SOPs Ready', 'day_offset' => 8, 'description' => 'Communication channels, trackers, and core playbooks configured.'],
                        ['title' => 'First-Week Review & Sign-Off', 'day_offset' => 14, 'description' => 'Client approval of recurring cadence and SLA metrics.'],
                    ],
                    'tasks' => [
                        ['title' => 'Send welcome packet and onboarding questionnaire', 'priority' => 'High', 'day_offset' => 1, 'milestone_title' => 'Kickoff & Access Complete', 'description' => 'Collect stakeholders, tools, and timezone preferences.'],
                        ['title' => 'Host kickoff alignment call', 'priority' => 'High', 'day_offset' => 2, 'milestone_title' => 'Kickoff & Access Complete', 'description' => 'Review deliverables, escalation paths, and meeting cadence.'],
                        ['title' => 'Verify password manager and tool access', 'priority' => 'Urgent', 'day_offset' => 3, 'milestone_title' => 'Kickoff & Access Complete', 'description' => 'Confirm least-privilege access across all required accounts.'],
                        ['title' => 'Configure shared project board and drive folders', 'priority' => 'Medium', 'day_offset' => 5, 'milestone_title' => 'Workspace & SOPs Ready', 'description' => 'Standardize naming conventions and reporting templates.'],
                        ['title' => 'Draft initial Standard Operating Procedures (SOPs)', 'priority' => 'High', 'day_offset' => 8, 'milestone_title' => 'Workspace & SOPs Ready', 'description' => 'Document repeatable workflows with screen captures.'],
                        ['title' => 'Run Day-14 check-in and finalize SLA sign-off', 'priority' => 'Medium', 'day_offset' => 14, 'milestone_title' => 'First-Week Review & Sign-Off', 'description' => 'Capture feedback and transition to steady-state retainer.'],
                    ],
                ],
                [
                    'name' => 'Executive Virtual Assistance Launch',
                    'category' => 'Executive',
                    'description' => '30-day ramp-up for dedicated executive support including inbox zero triage, calendar architecture, travel playbook, and weekly briefings.',
                    'default_budget' => 3600,
                    'estimated_days' => 30,
                    'is_system' => true,
                    'milestones' => [
                        ['title' => 'Inbox & Calendar Audit', 'day_offset' => 5, 'description' => 'Rules, labels, focus blocks, and scheduling preferences finalized.'],
                        ['title' => 'Live Triage & Travel Playbook', 'day_offset' => 15, 'description' => 'Assistant actively managing daily requests and bookings.'],
                        ['title' => '30-Day Executive Calibration', 'day_offset' => 30, 'description' => 'Full autonomous briefing cadence signed off.'],
                    ],
                    'tasks' => [
                        ['title' => 'Audit inbox categories and create filter rules', 'priority' => 'High', 'day_offset' => 2, 'milestone_title' => 'Inbox & Calendar Audit', 'description' => 'Separate urgent stakeholder threads, billing, and newsletters.'],
                        ['title' => 'Build ideal week calendar with timezone buffers', 'priority' => 'High', 'day_offset' => 4, 'milestone_title' => 'Inbox & Calendar Audit', 'description' => 'Protect deep-work blocks and standardize meeting lengths.'],
                        ['title' => 'Draft response templates for frequent inquiries', 'priority' => 'Medium', 'day_offset' => 9, 'milestone_title' => 'Live Triage & Travel Playbook', 'description' => 'Prepare approved tone-of-voice replies for intros and declines.'],
                        ['title' => 'Compile executive travel and vendor preference sheet', 'priority' => 'Low', 'day_offset' => 14, 'milestone_title' => 'Live Triage & Travel Playbook', 'description' => 'Record airlines, seating, loyalty IDs, and dietary notes.'],
                        ['title' => 'Deliver first weekly executive briefing deck', 'priority' => 'High', 'day_offset' => 21, 'milestone_title' => '30-Day Executive Calibration', 'description' => 'Summarize priorities, pending approvals, and upcoming meetings.'],
                        ['title' => 'Conduct 30-day optimization retrospective', 'priority' => 'Medium', 'day_offset' => 30, 'milestone_title' => '30-Day Executive Calibration', 'description' => 'Refine delegation boundaries based on first-month time saved.'],
                    ],
                ],
                [
                    'name' => 'Monthly Bookkeeping & Reconciliation',
                    'category' => 'Finance',
                    'description' => 'Structured 21-day bookkeeping close covering chart of accounts review, bank feed reconciliation, AP/AR ledger cleanup, and P&L reporting.',
                    'default_budget' => 2400,
                    'estimated_days' => 21,
                    'is_system' => true,
                    'milestones' => [
                        ['title' => 'Feeds & Source Docs Collected', 'day_offset' => 5, 'description' => 'Bank statements, receipts, and invoice exports gathered.'],
                        ['title' => 'Accounts Reconciled', 'day_offset' => 14, 'description' => 'All bank, card, and AP/AR variances investigated and cleared.'],
                        ['title' => 'Close Package Delivered', 'day_offset' => 21, 'description' => 'Reviewed P&L statement and cashflow summary shared.'],
                    ],
                    'tasks' => [
                        ['title' => 'Review chart of accounts and tax codes', 'priority' => 'High', 'day_offset' => 3, 'milestone_title' => 'Feeds & Source Docs Collected', 'description' => 'Ensure consistent expense categorization across currencies.'],
                        ['title' => 'Verify bank and corporate card feed syncs', 'priority' => 'High', 'day_offset' => 5, 'milestone_title' => 'Feeds & Source Docs Collected', 'description' => 'Confirm zero duplicate or missing statement dates.'],
                        ['title' => 'Categorize expenses and attach vendor receipts', 'priority' => 'Medium', 'day_offset' => 10, 'milestone_title' => 'Accounts Reconciled', 'description' => 'Flag unapproved or missing-receipt transactions for review.'],
                        ['title' => 'Reconcile accounts receivable and overdue invoices', 'priority' => 'High', 'day_offset' => 13, 'milestone_title' => 'Accounts Reconciled', 'description' => 'Match incoming payments against open invoice numbers.'],
                        ['title' => 'Prepare payroll journal entries', 'priority' => 'Medium', 'day_offset' => 17, 'milestone_title' => 'Close Package Delivered', 'description' => 'Record gross wages, bonuses, deductions, and net payouts.'],
                        ['title' => 'Generate and send monthly P&L PDF package', 'priority' => 'High', 'day_offset' => 21, 'milestone_title' => 'Close Package Delivered', 'description' => 'Include variance highlights and net margin commentary.'],
                    ],
                ],
                [
                    'name' => 'Social Media & Content Retainer',
                    'category' => 'Marketing',
                    'description' => 'End-to-end 30-day content cycle from brand voice alignment and editorial calendar planning through asset batching and analytics.',
                    'default_budget' => 2800,
                    'estimated_days' => 30,
                    'is_system' => true,
                    'milestones' => [
                        ['title' => 'Editorial Strategy Approved', 'day_offset' => 7, 'description' => 'Content pillars and monthly posting calendar signed off.'],
                        ['title' => 'Creative Assets Batched', 'day_offset' => 16, 'description' => 'Copy, visuals, and short-form assets approved and scheduled.'],
                        ['title' => 'Performance Report Delivered', 'day_offset' => 30, 'description' => 'Channel reach, engagement, and next-month recommendations.'],
                    ],
                    'tasks' => [
                        ['title' => 'Audit existing channels and define content pillars', 'priority' => 'Medium', 'day_offset' => 3, 'milestone_title' => 'Editorial Strategy Approved', 'description' => 'Benchmark competitor cadence and top-performing topics.'],
                        ['title' => 'Draft 30-day editorial calendar for review', 'priority' => 'High', 'day_offset' => 7, 'milestone_title' => 'Editorial Strategy Approved', 'description' => 'Map hooks, formats, CTAs, and target publish dates.'],
                        ['title' => 'Write post copy and design visual batch', 'priority' => 'High', 'day_offset' => 13, 'milestone_title' => 'Creative Assets Batched', 'description' => 'Produce templates aligned with brand typography and palette.'],
                        ['title' => 'Schedule approved queue in publishing tool', 'priority' => 'Medium', 'day_offset' => 16, 'milestone_title' => 'Creative Assets Batched', 'description' => 'Verify links, UTM parameters, and alt text accessibility.'],
                        ['title' => 'Run daily community engagement & inbox triage', 'priority' => 'Low', 'day_offset' => 24, 'milestone_title' => 'Performance Report Delivered', 'description' => 'Respond to comments and log qualified inquiries in Leads.'],
                        ['title' => 'Compile monthly analytics & insights deck', 'priority' => 'High', 'day_offset' => 30, 'milestone_title' => 'Performance Report Delivered', 'description' => 'Highlight top posts, follower growth, and test backlog.'],
                    ],
                ],
                [
                    'name' => 'Web Application Delivery Sprint',
                    'category' => 'Engineering',
                    'description' => '45-day full-stack delivery blueprint covering discovery specs, database migrations, core implementation, QA audit, and launch handoff.',
                    'default_budget' => 8500,
                    'estimated_days' => 45,
                    'is_system' => true,
                    'milestones' => [
                        ['title' => 'Architecture & Specs Locked', 'day_offset' => 10, 'description' => 'Wireframes, API contracts, and migration schema approved.'],
                        ['title' => 'Feature-Complete Staging Build', 'day_offset' => 32, 'description' => 'All core backend routes and frontend views deployed to staging.'],
                        ['title' => 'QA, Security & Production Launch', 'day_offset' => 45, 'description' => 'Regression checks passed and production handover completed.'],
                    ],
                    'tasks' => [
                        ['title' => 'Document user stories and acceptance criteria', 'priority' => 'High', 'day_offset' => 4, 'milestone_title' => 'Architecture & Specs Locked', 'description' => 'Prioritize MVP deliverables and edge cases with client.'],
                        ['title' => 'Design database migrations and API contract', 'priority' => 'Urgent', 'day_offset' => 8, 'milestone_title' => 'Architecture & Specs Locked', 'description' => 'Define tables, indexes, validation rules, and RBAC scopes.'],
                        ['title' => 'Implement authentication and core API endpoints', 'priority' => 'High', 'day_offset' => 18, 'milestone_title' => 'Feature-Complete Staging Build', 'description' => 'Build parameterized CRUD controllers and role guards.'],
                        ['title' => 'Build responsive frontend views and states', 'priority' => 'High', 'day_offset' => 28, 'milestone_title' => 'Feature-Complete Staging Build', 'description' => 'Cover loading, empty, error, and validated form flows.'],
                        ['title' => 'Execute QA regression and security checklist', 'priority' => 'Urgent', 'day_offset' => 39, 'milestone_title' => 'QA, Security & Production Launch', 'description' => 'Verify access controls, input checks, and mobile layouts.'],
                        ['title' => 'Deploy to production and deliver runbook', 'priority' => 'High', 'day_offset' => 45, 'milestone_title' => 'QA, Security & Production Launch', 'description' => 'Verify health checks, backups, and team documentation.'],
                    ],
                ],
            ];

            foreach ($templates as $tpl) {
                ProjectTemplate::create($tpl);
            }
        }
    }
}
