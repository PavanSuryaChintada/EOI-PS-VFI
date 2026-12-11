import { useMemo } from 'react'

export interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  pageSize?: number
  totalItems?: number
  showPageSizeSelector?: boolean
  pageSizeOptions?: number[]
  onPageSizeChange?: (size: number) => void
}

/** Reusable pagination component with page navigation and optional page size selector. */
export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  pageSize = 20,
  totalItems,
  showPageSizeSelector = false,
  pageSizeOptions = [10, 20, 50, 100],
  onPageSizeChange,
}: PaginationProps) {
  const pages = useMemo(() => {
    const pageNumbers: (number | string)[] = []
    const maxVisible = 5

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i)
      }
    } else {
      pageNumbers.push(1)
      
      if (currentPage > 3) {
        pageNumbers.push('...')
      }
      
      const start = Math.max(2, currentPage - 1)
      const end = Math.min(totalPages - 1, currentPage + 1)
      
      for (let i = start; i <= end; i++) {
        pageNumbers.push(i)
      }
      
      if (currentPage < totalPages - 2) {
        pageNumbers.push('...')
      }
      
      pageNumbers.push(totalPages)
    }
    
    return pageNumbers
  }, [currentPage, totalPages])

  const startIndex = totalItems ? (currentPage - 1) * pageSize + 1 : 0
  const endIndex = totalItems ? Math.min(currentPage * pageSize, totalItems) : 0

  return (
    <div className="pagination">
      {totalItems && (
        <div className="pagination__info">
          Showing {startIndex} to {endIndex} of {totalItems} items
        </div>
      )}
      
      <div className="pagination__controls">
        <button
          className="pagination__btn"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
        >
          ←
        </button>
        
        <div className="pagination__pages">
          {pages.map((page, i) => (
            typeof page === 'number' ? (
              <button
                key={i}
                className={`pagination__page ${page === currentPage ? 'pagination__page--active' : ''}`}
                onClick={() => onPageChange(page)}
                aria-label={`Page ${page}`}
                aria-current={page === currentPage ? 'page' : undefined}
              >
                {page}
              </button>
            ) : (
              <span key={i} className="pagination__ellipsis">
                {page}
              </span>
            )
          ))}
        </div>
        
        <button
          className="pagination__btn"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
        >
          →
        </button>
      </div>

      {showPageSizeSelector && onPageSizeChange && (
        <div className="pagination__size">
          <label htmlFor="page-size">Items per page:</label>
          <select
            id="page-size"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="pagination__select"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}
