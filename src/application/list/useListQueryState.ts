import { useCallback, useState, type Dispatch, type SetStateAction } from 'react'

type BaseListQuery = {
  take?: number
  skip?: number
}

type UseListQueryStateResult<TQuery extends BaseListQuery> = {
  query: TQuery
  setQuery: Dispatch<SetStateAction<TQuery>>
  pageSize: number
  currentPage: number
  getTotalPages: (totalItems: number) => number
  resetToFirstPage: () => void
  goToNextPage: (totalItems: number) => void
  goToPrevPage: () => void
}

export function useListQueryState<TQuery extends BaseListQuery>(
  initialQuery: TQuery,
): UseListQueryStateResult<TQuery> {
  const [query, setQuery] = useState<TQuery>(initialQuery)

  const pageSize = query.take ?? 10
  const currentPage = Math.floor((query.skip ?? 0) / pageSize) + 1
  const getTotalPages = useCallback((totalItems: number) => Math.ceil(totalItems / pageSize) || 1, [pageSize])

  const resetToFirstPage = useCallback(() => {
    setQuery(prev => ({ ...prev, skip: 0 }))
  }, [])

  const goToNextPage = useCallback((totalItems: number) => {
    setQuery(prev => {
      const prevPageSize = prev.take ?? 10
      const prevCurrentPage = Math.floor((prev.skip ?? 0) / prevPageSize) + 1
      const prevTotalPages = Math.ceil(totalItems / prevPageSize) || 1
      if (prevCurrentPage >= prevTotalPages) {
        return prev
      }

      return {
        ...prev,
        skip: (prev.skip ?? 0) + prevPageSize,
      }
    })
  }, [])

  const goToPrevPage = useCallback(() => {
    setQuery(prev => ({
      ...prev,
      skip: Math.max(0, (prev.skip ?? 0) - (prev.take ?? 10)),
    }))
  }, [])

  return {
    query,
    setQuery,
    pageSize,
    currentPage,
    getTotalPages,
    resetToFirstPage,
    goToNextPage,
    goToPrevPage,
  }
}