import { z } from 'zod';
export declare const registerSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    companyName: z.ZodString;
    currency: z.ZodDefault<z.ZodString>;
    timezone: z.ZodDefault<z.ZodString>;
    industry: z.ZodOptional<z.ZodString>;
    teamSize: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    password: string;
    companyName: string;
    currency: string;
    timezone: string;
    industry?: string | undefined;
    teamSize?: string | undefined;
}, {
    name: string;
    email: string;
    password: string;
    companyName: string;
    currency?: string | undefined;
    timezone?: string | undefined;
    industry?: string | undefined;
    teamSize?: string | undefined;
}>;
export type RegisterInput = z.infer<typeof registerSchema>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export type LoginInput = z.infer<typeof loginSchema>;
export declare const createWorkspaceSchema: z.ZodObject<{
    name: z.ZodString;
    currency: z.ZodDefault<z.ZodString>;
    timezone: z.ZodDefault<z.ZodString>;
    industry: z.ZodOptional<z.ZodString>;
    teamSize: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    currency: string;
    timezone: string;
    industry?: string | undefined;
    teamSize?: string | undefined;
}, {
    name: string;
    currency?: string | undefined;
    timezone?: string | undefined;
    industry?: string | undefined;
    teamSize?: string | undefined;
}>;
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export declare const inviteUserSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    role: z.ZodEnum<["admin", "sales_manager", "sales_rep", "viewer"]>;
    teamId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    role: "admin" | "sales_manager" | "sales_rep" | "viewer";
    teamId?: string | undefined;
}, {
    name: string;
    email: string;
    role: "admin" | "sales_manager" | "sales_rep" | "viewer";
    teamId?: string | undefined;
}>;
export type InviteUserInput = z.infer<typeof inviteUserSchema>;
export declare const baseContactSchema: z.ZodObject<{
    firstName: z.ZodString;
    lastName: z.ZodDefault<z.ZodString>;
    email: z.ZodUnion<[z.ZodString, z.ZodLiteral<"">]>;
    phone: z.ZodOptional<z.ZodString>;
    jobTitle: z.ZodOptional<z.ZodString>;
    companyId: z.ZodOptional<z.ZodString>;
    ownerId: z.ZodOptional<z.ZodString>;
    lifecycleStage: z.ZodDefault<z.ZodEnum<["Lead", "Qualified", "Customer", "Lost / Inactive"]>>;
    source: z.ZodDefault<z.ZodString>;
    tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    doNotContact: z.ZodDefault<z.ZodBoolean>;
    address: z.ZodOptional<z.ZodObject<{
        street: z.ZodOptional<z.ZodString>;
        city: z.ZodOptional<z.ZodString>;
        state: z.ZodOptional<z.ZodString>;
        country: z.ZodOptional<z.ZodString>;
        postalCode: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    }, {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    }>>;
    custom: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>;
}, "strip", z.ZodTypeAny, {
    email: string;
    firstName: string;
    lastName: string;
    lifecycleStage: "Lead" | "Qualified" | "Customer" | "Lost / Inactive";
    source: string;
    tags: string[];
    doNotContact: boolean;
    custom?: Record<string, any> | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}, {
    email: string;
    firstName: string;
    custom?: Record<string, any> | undefined;
    lastName?: string | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    lifecycleStage?: "Lead" | "Qualified" | "Customer" | "Lost / Inactive" | undefined;
    source?: string | undefined;
    tags?: string[] | undefined;
    doNotContact?: boolean | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}>;
export declare const createContactSchema: z.ZodEffects<z.ZodObject<{
    firstName: z.ZodString;
    lastName: z.ZodDefault<z.ZodString>;
    email: z.ZodUnion<[z.ZodString, z.ZodLiteral<"">]>;
    phone: z.ZodOptional<z.ZodString>;
    jobTitle: z.ZodOptional<z.ZodString>;
    companyId: z.ZodOptional<z.ZodString>;
    ownerId: z.ZodOptional<z.ZodString>;
    lifecycleStage: z.ZodDefault<z.ZodEnum<["Lead", "Qualified", "Customer", "Lost / Inactive"]>>;
    source: z.ZodDefault<z.ZodString>;
    tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    doNotContact: z.ZodDefault<z.ZodBoolean>;
    address: z.ZodOptional<z.ZodObject<{
        street: z.ZodOptional<z.ZodString>;
        city: z.ZodOptional<z.ZodString>;
        state: z.ZodOptional<z.ZodString>;
        country: z.ZodOptional<z.ZodString>;
        postalCode: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    }, {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    }>>;
    custom: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>;
}, "strip", z.ZodTypeAny, {
    email: string;
    firstName: string;
    lastName: string;
    lifecycleStage: "Lead" | "Qualified" | "Customer" | "Lost / Inactive";
    source: string;
    tags: string[];
    doNotContact: boolean;
    custom?: Record<string, any> | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}, {
    email: string;
    firstName: string;
    custom?: Record<string, any> | undefined;
    lastName?: string | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    lifecycleStage?: "Lead" | "Qualified" | "Customer" | "Lost / Inactive" | undefined;
    source?: string | undefined;
    tags?: string[] | undefined;
    doNotContact?: boolean | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}>, {
    email: string;
    firstName: string;
    lastName: string;
    lifecycleStage: "Lead" | "Qualified" | "Customer" | "Lost / Inactive";
    source: string;
    tags: string[];
    doNotContact: boolean;
    custom?: Record<string, any> | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}, {
    email: string;
    firstName: string;
    custom?: Record<string, any> | undefined;
    lastName?: string | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    lifecycleStage?: "Lead" | "Qualified" | "Customer" | "Lost / Inactive" | undefined;
    source?: string | undefined;
    tags?: string[] | undefined;
    doNotContact?: boolean | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}>;
export type CreateContactInput = z.infer<typeof createContactSchema>;
export declare const updateContactSchema: z.ZodObject<{
    firstName: z.ZodOptional<z.ZodString>;
    lastName: z.ZodOptional<z.ZodDefault<z.ZodString>>;
    email: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodLiteral<"">]>>;
    phone: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    jobTitle: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    companyId: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    ownerId: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    lifecycleStage: z.ZodOptional<z.ZodDefault<z.ZodEnum<["Lead", "Qualified", "Customer", "Lost / Inactive"]>>>;
    source: z.ZodOptional<z.ZodDefault<z.ZodString>>;
    tags: z.ZodOptional<z.ZodDefault<z.ZodArray<z.ZodString, "many">>>;
    doNotContact: z.ZodOptional<z.ZodDefault<z.ZodBoolean>>;
    address: z.ZodOptional<z.ZodOptional<z.ZodObject<{
        street: z.ZodOptional<z.ZodString>;
        city: z.ZodOptional<z.ZodString>;
        state: z.ZodOptional<z.ZodString>;
        country: z.ZodOptional<z.ZodString>;
        postalCode: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    }, {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    }>>>;
    custom: z.ZodOptional<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>>;
}, "strip", z.ZodTypeAny, {
    email?: string | undefined;
    custom?: Record<string, any> | undefined;
    firstName?: string | undefined;
    lastName?: string | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    lifecycleStage?: "Lead" | "Qualified" | "Customer" | "Lost / Inactive" | undefined;
    source?: string | undefined;
    tags?: string[] | undefined;
    doNotContact?: boolean | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}, {
    email?: string | undefined;
    custom?: Record<string, any> | undefined;
    firstName?: string | undefined;
    lastName?: string | undefined;
    phone?: string | undefined;
    jobTitle?: string | undefined;
    companyId?: string | undefined;
    ownerId?: string | undefined;
    lifecycleStage?: "Lead" | "Qualified" | "Customer" | "Lost / Inactive" | undefined;
    source?: string | undefined;
    tags?: string[] | undefined;
    doNotContact?: boolean | undefined;
    address?: {
        street?: string | undefined;
        city?: string | undefined;
        state?: string | undefined;
        country?: string | undefined;
        postalCode?: string | undefined;
    } | undefined;
}>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export declare const createCompanySchema: z.ZodObject<{
    name: z.ZodString;
    domain: z.ZodOptional<z.ZodString>;
    industry: z.ZodOptional<z.ZodString>;
    size: z.ZodOptional<z.ZodString>;
    phone: z.ZodOptional<z.ZodString>;
    ownerId: z.ZodOptional<z.ZodString>;
    annualRevenue: z.ZodOptional<z.ZodNumber>;
    city: z.ZodOptional<z.ZodString>;
    country: z.ZodOptional<z.ZodString>;
    tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    custom: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    tags: string[];
    industry?: string | undefined;
    custom?: Record<string, any> | undefined;
    phone?: string | undefined;
    ownerId?: string | undefined;
    city?: string | undefined;
    country?: string | undefined;
    domain?: string | undefined;
    size?: string | undefined;
    annualRevenue?: number | undefined;
}, {
    name: string;
    industry?: string | undefined;
    custom?: Record<string, any> | undefined;
    phone?: string | undefined;
    ownerId?: string | undefined;
    tags?: string[] | undefined;
    city?: string | undefined;
    country?: string | undefined;
    domain?: string | undefined;
    size?: string | undefined;
    annualRevenue?: number | undefined;
}>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export declare const updateCompanySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    domain: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    industry: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    size: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    phone: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    ownerId: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    annualRevenue: z.ZodOptional<z.ZodOptional<z.ZodNumber>>;
    city: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    country: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    tags: z.ZodOptional<z.ZodDefault<z.ZodArray<z.ZodString, "many">>>;
    custom: z.ZodOptional<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodAny>>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    industry?: string | undefined;
    custom?: Record<string, any> | undefined;
    phone?: string | undefined;
    ownerId?: string | undefined;
    tags?: string[] | undefined;
    city?: string | undefined;
    country?: string | undefined;
    domain?: string | undefined;
    size?: string | undefined;
    annualRevenue?: number | undefined;
}, {
    name?: string | undefined;
    industry?: string | undefined;
    custom?: Record<string, any> | undefined;
    phone?: string | undefined;
    ownerId?: string | undefined;
    tags?: string[] | undefined;
    city?: string | undefined;
    country?: string | undefined;
    domain?: string | undefined;
    size?: string | undefined;
    annualRevenue?: number | undefined;
}>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export declare const mergeContactsSchema: z.ZodObject<{
    primaryContactId: z.ZodString;
    secondaryContactId: z.ZodString;
    fieldSelections: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<["primary", "secondary"]>>>;
}, "strip", z.ZodTypeAny, {
    primaryContactId: string;
    secondaryContactId: string;
    fieldSelections?: Record<string, "primary" | "secondary"> | undefined;
}, {
    primaryContactId: string;
    secondaryContactId: string;
    fieldSelections?: Record<string, "primary" | "secondary"> | undefined;
}>;
export type MergeContactsInput = z.infer<typeof mergeContactsSchema>;
