import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  companyName: z.string().min(2, 'Company name is required'),
  currency: z.string().default('USD'),
  timezone: z.string().default('UTC'),
  industry: z.string().optional(),
  teamSize: z.string().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const createWorkspaceSchema = z.object({
  name: z.string().min(2, 'Workspace name must be at least 2 characters'),
  currency: z.string().min(1, 'Currency is required').default('USD'),
  timezone: z.string().min(1, 'Timezone is required').default('UTC'),
  industry: z.string().optional(),
  teamSize: z.string().optional(),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const inviteUserSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email address'),
  role: z.enum(['admin', 'sales_manager', 'sales_rep', 'viewer']),
  teamId: z.string().optional(),
});

export type InviteUserInput = z.infer<typeof inviteUserSchema>;

// Contacts Schemas
export const baseContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().default(''),
  email: z.string().email('Valid email is required').or(z.literal('')),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  companyId: z.string().optional(),
  ownerId: z.string().optional(),
  lifecycleStage: z.enum(['Lead', 'Qualified', 'Customer', 'Lost / Inactive']).default('Lead'),
  source: z.string().default('Manual'),
  tags: z.array(z.string()).default([]),
  doNotContact: z.boolean().default(false),
  address: z
    .object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      country: z.string().optional(),
      postalCode: z.string().optional(),
    })
    .optional(),
  custom: z.record(z.any()).optional(),
});

export const createContactSchema = baseContactSchema.refine(data => data.email || data.phone, {
  message: 'Either email or phone is required to create a contact',
  path: ['email'],
});

export type CreateContactInput = z.infer<typeof createContactSchema>;

export const updateContactSchema = baseContactSchema.partial();
export type UpdateContactInput = z.infer<typeof updateContactSchema>;

// Companies Schemas
export const createCompanySchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  domain: z.string().optional(),
  industry: z.string().optional(),
  size: z.string().optional(),
  phone: z.string().optional(),
  ownerId: z.string().optional(), // In backend controller, will default to current user if not provided
  annualRevenue: z.number().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  tags: z.array(z.string()).default([]),
  custom: z.record(z.any()).optional(),
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

export const updateCompanySchema = createCompanySchema.partial();
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;

export const mergeContactsSchema = z.object({
  primaryContactId: z.string().min(1, 'Primary contact ID is required'),
  secondaryContactId: z.string().min(1, 'Secondary contact ID is required'),
  fieldSelections: z.record(z.enum(['primary', 'secondary'])).optional(),
});

export type MergeContactsInput = z.infer<typeof mergeContactsSchema>;
