"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mergeContactsSchema = exports.updateCompanySchema = exports.createCompanySchema = exports.updateContactSchema = exports.createContactSchema = exports.baseContactSchema = exports.inviteUserSchema = exports.createWorkspaceSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Name must be at least 2 characters'),
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(8, 'Password must be at least 8 characters'),
    companyName: zod_1.z.string().min(2, 'Company name is required'),
    currency: zod_1.z.string().default('USD'),
    timezone: zod_1.z.string().default('UTC'),
    industry: zod_1.z.string().optional(),
    teamSize: zod_1.z.string().optional(),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email address'),
    password: zod_1.z.string().min(1, 'Password is required'),
});
exports.createWorkspaceSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Workspace name must be at least 2 characters'),
    currency: zod_1.z.string().min(1, 'Currency is required').default('USD'),
    timezone: zod_1.z.string().min(1, 'Timezone is required').default('UTC'),
    industry: zod_1.z.string().optional(),
    teamSize: zod_1.z.string().optional(),
});
exports.inviteUserSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Name is required'),
    email: zod_1.z.string().email('Invalid email address'),
    role: zod_1.z.enum(['admin', 'sales_manager', 'sales_rep', 'viewer']),
    teamId: zod_1.z.string().optional(),
});
// Contacts Schemas
exports.baseContactSchema = zod_1.z.object({
    firstName: zod_1.z.string().min(1, 'First name is required'),
    lastName: zod_1.z.string().default(''),
    email: zod_1.z.string().email('Valid email is required').or(zod_1.z.literal('')),
    phone: zod_1.z.string().optional(),
    jobTitle: zod_1.z.string().optional(),
    companyId: zod_1.z.string().optional(),
    ownerId: zod_1.z.string().optional(),
    lifecycleStage: zod_1.z.enum(['Lead', 'Qualified', 'Customer', 'Lost / Inactive']).default('Lead'),
    source: zod_1.z.string().default('Manual'),
    tags: zod_1.z.array(zod_1.z.string()).default([]),
    doNotContact: zod_1.z.boolean().default(false),
    address: zod_1.z
        .object({
        street: zod_1.z.string().optional(),
        city: zod_1.z.string().optional(),
        state: zod_1.z.string().optional(),
        country: zod_1.z.string().optional(),
        postalCode: zod_1.z.string().optional(),
    })
        .optional(),
    custom: zod_1.z.record(zod_1.z.any()).optional(),
});
exports.createContactSchema = exports.baseContactSchema.refine(data => data.email || data.phone, {
    message: 'Either email or phone is required to create a contact',
    path: ['email'],
});
exports.updateContactSchema = exports.baseContactSchema.partial();
// Companies Schemas
exports.createCompanySchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Company name is required'),
    domain: zod_1.z.string().optional(),
    industry: zod_1.z.string().optional(),
    size: zod_1.z.string().optional(),
    phone: zod_1.z.string().optional(),
    ownerId: zod_1.z.string().optional(), // In backend controller, will default to current user if not provided
    annualRevenue: zod_1.z.number().optional(),
    city: zod_1.z.string().optional(),
    country: zod_1.z.string().optional(),
    tags: zod_1.z.array(zod_1.z.string()).default([]),
    custom: zod_1.z.record(zod_1.z.any()).optional(),
});
exports.updateCompanySchema = exports.createCompanySchema.partial();
exports.mergeContactsSchema = zod_1.z.object({
    primaryContactId: zod_1.z.string().min(1, 'Primary contact ID is required'),
    secondaryContactId: zod_1.z.string().min(1, 'Secondary contact ID is required'),
    fieldSelections: zod_1.z.record(zod_1.z.enum(['primary', 'secondary'])).optional(),
});
