import { z } from 'zod'

export const ENROLLMENT_APPLICATION_STATUSES = [
  'pending',
  'approved',
  'rejected',
] as const

export const enrollmentApplicationStatusSchema = z.enum(
  ENROLLMENT_APPLICATION_STATUSES,
)

export const enrollmentSearchSchema = z.object({
  status: enrollmentApplicationStatusSchema.optional(),
})

export type EnrollmentApplicationStatus = z.infer<
  typeof enrollmentApplicationStatusSchema
>
