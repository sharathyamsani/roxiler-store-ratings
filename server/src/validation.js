import { z } from 'zod';

export const emailSchema = z.string().email();
export const nameSchema = z.string().min(20).max(60);
export const addressSchema = z.string().min(1).max(400);

export const passwordSchema = z
  .string()
  .min(8)
  .max(16)
  .refine((v) => /[A-Z]/.test(v), 'Must contain at least one uppercase letter')
  .refine((v) => /[^A-Za-z0-9]/.test(v), 'Must contain at least one special character');

export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  password: passwordSchema
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1)
});

export const updatePasswordSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: passwordSchema
});

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  password: passwordSchema,
  role: z.enum(['ADMIN', 'USER', 'OWNER'])
});

export const createStoreSchema = z.object({
  name: z.string().min(1).max(120),
  email: emailSchema,
  address: addressSchema,
  ownerUserId: z.number().int().positive().optional()
});

export const ratingSchema = z.object({
  rating: z.number().int().min(1).max(5)
});
