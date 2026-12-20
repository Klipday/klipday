/**
 * One-off script that creates a single admin account, meant for the live database.
 * Credentials come from environment variables so they never land in code, git or logs:
 *   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FULL_NAME
 * Unlike prisma/seed.ts it never overwrites an existing account and never creates test accounts.
 */
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { Role, Status } from '../generated/prisma/enums.js';
import { AUTH_SALT_ROUNDS } from '../features/authentication/auth.constants.js';
import { prisma } from '../utils/prisma.js';

// Admins can approve payouts and refunds, so they get a longer minimum than the 8 used at sign-up.
const MIN_ADMIN_PASSWORD_LENGTH = 12;
const MAX_ADMIN_FULL_NAME_LENGTH = 100;
const PRISMA_UNIQUE_VIOLATION_CODE = 'P2002';

const CREATE_ADMIN_MESSAGES = {
  EMAIL_INVALID: 'ADMIN_EMAIL must be a valid email address.',
  PASSWORD_MIN_LENGTH: `ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters.`,
  PASSWORD_UPPERCASE: 'ADMIN_PASSWORD must contain at least one uppercase letter.',
  PASSWORD_LOWERCASE: 'ADMIN_PASSWORD must contain at least one lowercase letter.',
  PASSWORD_NUMBER: 'ADMIN_PASSWORD must contain at least one number.',
  PASSWORD_SYMBOL: 'ADMIN_PASSWORD must contain at least one symbol.',
  FULL_NAME_REQUIRED: 'ADMIN_FULL_NAME is required.',
  FULL_NAME_TOO_LONG: `ADMIN_FULL_NAME must be at most ${MAX_ADMIN_FULL_NAME_LENGTH} characters.`,
  EMAIL_TAKEN: 'An account with this email already exists. Nothing was changed.',
} as const;

const createAdminInputSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email(CREATE_ADMIN_MESSAGES.EMAIL_INVALID)),
  password: z
    .string()
    .min(MIN_ADMIN_PASSWORD_LENGTH, CREATE_ADMIN_MESSAGES.PASSWORD_MIN_LENGTH)
    .regex(/[A-Z]/, CREATE_ADMIN_MESSAGES.PASSWORD_UPPERCASE)
    .regex(/[a-z]/, CREATE_ADMIN_MESSAGES.PASSWORD_LOWERCASE)
    .regex(/[0-9]/, CREATE_ADMIN_MESSAGES.PASSWORD_NUMBER)
    .regex(/[^A-Za-z0-9]/, CREATE_ADMIN_MESSAGES.PASSWORD_SYMBOL),
  fullName: z
    .string()
    .trim()
    .min(1, CREATE_ADMIN_MESSAGES.FULL_NAME_REQUIRED)
    .max(MAX_ADMIN_FULL_NAME_LENGTH, CREATE_ADMIN_MESSAGES.FULL_NAME_TOO_LONG),
});

type CreateAdminInput = z.infer<typeof createAdminInputSchema>;

/**
 * Reads and validates the admin credentials from environment variables.
 *
 * @returns The validated input, or null after printing every validation problem.
 */
function ReadCreateAdminInput(): CreateAdminInput | null {
  const rawInput = {
    email: process.env.ADMIN_EMAIL ?? '',
    password: process.env.ADMIN_PASSWORD ?? '',
    fullName: process.env.ADMIN_FULL_NAME ?? '',
  };
  const parsedInput = createAdminInputSchema.safeParse(rawInput);

  if (!parsedInput.success) {
    for (const issue of parsedInput.error.issues) {
      console.error(`[CreateAdmin] ${issue.message}`);
    }
    return null;
  }

  const result = parsedInput.data;
  return result;
}

/**
 * Checks whether an error is Prisma's unique constraint violation.
 *
 * @param error - The caught error.
 * @returns True when the error is a P2002 unique violation.
 */
function IsUniqueViolation(error: unknown): boolean {
  const isKnownRequestError = error instanceof Prisma.PrismaClientKnownRequestError;
  const result = isKnownRequestError && error.code === PRISMA_UNIQUE_VIOLATION_CODE;
  return result;
}

/**
 * Creates the admin account and its admin profile in one atomic nested write.
 *
 * @param input - The validated admin credentials.
 * @returns Promise that resolves once the account is created.
 */
async function CreateAdminAccount(input: CreateAdminInput): Promise<void> {
  const passwordHash = await bcrypt.hash(input.password, AUTH_SALT_ROUNDS);

  const adminCreatePayload = {
    data: {
      email: input.email,
      passwordHash,
      role: Role.ADMIN,
      isEmailVerified: true,
      status: Status.ACTIVE,
      admin: {
        create: {
          fullName: input.fullName,
          status: Status.ACTIVE,
        },
      },
    },
    select: {
      id: true,
      email: true,
      admin: { select: { fullName: true } },
    },
  };

  const account = await prisma.account.create(adminCreatePayload);

  console.log('[CreateAdmin] Admin account created:');
  console.log(`  - Account ID: ${account.id}`);
  console.log(`  - Email: ${account.email}`);
  console.log(`  - Full Name: ${account.admin?.fullName ?? 'none'}`);
}

/**
 * Entry point: validates input, creates the admin, and sets the exit code.
 *
 * @returns Promise that resolves when the script finishes.
 */
async function Main(): Promise<void> {
  const input = ReadCreateAdminInput();

  if (!input) {
    process.exitCode = 1;
    await prisma.$disconnect();
    return;
  }

  try {
    await CreateAdminAccount(input);
  } catch (error) {
    process.exitCode = 1;
    const isEmailTaken = IsUniqueViolation(error);
    if (isEmailTaken) {
      console.error(`[CreateAdmin] ${CREATE_ADMIN_MESSAGES.EMAIL_TAKEN}`);
    } else {
      console.error('[CreateAdmin] Failed to create admin account:', error);
    }
  } finally {
    await prisma.$disconnect();
  }
}

void Main();
