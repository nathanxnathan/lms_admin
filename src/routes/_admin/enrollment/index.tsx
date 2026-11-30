import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { DataTable } from '@/components/organisms/DataTable'
import type { DataTableColumn } from '@/components/organisms/DataTable'
import { listEnrollmentApplications } from '@/features/enrollment/enrollment.api'
import {
  enrollmentApplicationStatusSchema,
  enrollmentSearchSchema,
} from '@/features/enrollment/enrollment.schema'
import type { EnrollmentApplication } from '@/features/enrollment/enrollment.types'
import { elegantFormat } from '@/lib/utils'

const PAGE_SIZE = 100

export const Route = createFileRoute('/_admin/enrollment/')({
  validateSearch: enrollmentSearchSchema,
  loaderDeps: ({ search }) => ({ status: search.status }),
  loader: ({ deps }) =>
    listEnrollmentApplications({
      page: 1,
      pageSize: PAGE_SIZE,
      status: deps.status,
    }),
  component: EnrollmentPage,
})

const formatApplicationValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') {
    return '—'
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value)
  }
  return JSON.stringify(value)
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const getStringField = (
  value: unknown,
  fieldName: string,
): string | undefined => {
  if (!isRecord(value)) {
    return undefined
  }

  const fieldValue = value[fieldName]
  return typeof fieldValue === 'string' ? fieldValue : undefined
}

const renderDepartment = (value: unknown): ReactNode => {
  const code = getStringField(value, 'code')
  const name = getStringField(value, 'name')

  if (code === undefined) {
    return '—'
  }

  return <span title={name}>{code}</span>
}

const renderCourses = (value: unknown): string => {
  if (!Array.isArray(value)) {
    return '—'
  }

  const courseCodes = value.flatMap((course) => {
    const code = getStringField(course, 'code')
    return code === undefined ? [] : [code]
  })

  return courseCodes.length > 0 ? courseCodes.join(', ') : '—'
}

const renderCellValue = (fieldName: string, value: unknown): ReactNode => {
  if (fieldName === 'department') {
    return renderDepartment(value)
  }
  if (fieldName === 'courses') {
    return renderCourses(value)
  }
  return formatApplicationValue(value)
}

function EnrollmentPage(): React.ReactElement {
  const { data: applications } = Route.useLoaderData()
  const { status } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const columns = useMemo<DataTableColumn<EnrollmentApplication>[]>(() => {
    const fieldNames = [
      ...new Set(
        applications.flatMap((application) =>
          Object.keys(application).filter((key) => key !== '__rowKey'),
        ),
      ),
    ]

    return fieldNames.map((fieldName) => ({
      id: fieldName,
      header: elegantFormat(fieldName),
      cell: (application) => renderCellValue(fieldName, application[fieldName]),
    }))
  }, [applications])

  const handleStatusChange = (value: string): void => {
    const parsedStatus = enrollmentApplicationStatusSchema.safeParse(value)
    const nextStatus =
      value === '' || !parsedStatus.success ? undefined : parsedStatus.data

    void navigate({
      search: (previous) => ({
        ...previous,
        status: nextStatus,
      }),
    })
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="island-kicker">Enrollment management</p>
          <h1 className="text-2xl font-bold text-(--sea-ink)">Enrollments</h1>
          <p className="text-sm text-(--sea-ink-soft)">
            Review and filter enrollment applications.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            className="text-sm font-medium text-(--sea-ink)"
            htmlFor="status"
          >
            Status
          </label>
          <select
            className="demo-input min-w-48"
            id="status"
            value={status ?? ''}
            onChange={(event) => handleStatusChange(event.currentTarget.value)}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <DataTable
        caption="Enrollment applications"
        columns={columns}
        data={applications}
        emptyMessage="No enrollment applications found."
        getRowId={(application) => application.__rowKey}
      />
    </section>
  )
}
