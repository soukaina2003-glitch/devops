import EmptyState from './EmptyState';
import LoadingSkeleton from './LoadingSkeleton';
import Pagination from './Pagination';

const DataTable = ({
  columns,
  data = [],
  loading = false,
  emptyTitle = 'Aucun élément trouvé',
  emptyDescription,
  emptyAction,
  page,
  totalPages,
  totalElements,
  pageSize = 10,
  onPageChange,
  onRowClick,
  rowClassName,
}) => {
  if (loading && data.length === 0) {
    return <LoadingSkeleton variant="table" rows={6} />;
  }

  return (
    <div className="ef-card" style={{ overflow: 'hidden' }}>
      {data.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      ) : (
        <div className="ef-table-wrap">
          <table className="ef-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} style={col.headerStyle}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, rowIndex) => (
                <tr
                  key={row.id ?? rowIndex}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={rowClassName ? rowClassName(row) : undefined}
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key} style={col.cellStyle}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {onPageChange && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
};

export default DataTable;
