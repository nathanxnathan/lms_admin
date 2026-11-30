import { apiClient } from '@/lib/apiClient'
import type { EnrollmentApplicationStatus } from '@/features/enrollment/enrollment.schema'
import type { EnrollmentApplication } from '@/features/enrollment/enrollment.types'

export type ListEnrollmentApplicationsParams = {
  page: number
  pageSize: number
  status?: EnrollmentApplicationStatus
}

export type ListEnrollmentApplicationsResponse = {
  data: EnrollmentApplication[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseEnrollmentApplication = (
  value: unknown,
  index: number,
): EnrollmentApplication => {
  if (!isRecord(value)) {
    throw new Error(
      'The enrollment applications response contains an invalid application.',
    )
  }

  const id = value.id
  const rowKey =
    typeof id === 'string' || typeof id === 'number'
      ? String(id)
      : `application-${index}`

  return { ...value, __rowKey: rowKey }
}

export const listEnrollmentApplications = async (
  params: ListEnrollmentApplicationsParams,
): Promise<ListEnrollmentApplicationsResponse> => {
  const query = new URLSearchParams()
  if (params.status !== undefined) {
    query.set('status', params.status)
  }
  query.set('page', String(params.page))
  query.set('pageSize', String(params.pageSize))

  const payload = await apiClient.get<unknown>(
    `/api/enrollments/admin/applications?${query.toString()}`,
  )

  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new Error(
      'The enrollment applications response must contain a data array.',
    )
  }

  const applications = payload.data.map(parseEnrollmentApplication)
  return { data: applications }
}
