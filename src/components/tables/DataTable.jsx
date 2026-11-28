import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Hash,
  Type,
  Calendar,
  ToggleLeft,
  HelpCircle,
  Copy,
  Check,
} from 'lucide-react';

export const DataTable = ({
  columns = [],
  records = [],
  inferredTypes = {},
  totalRows = 0,
  page = 1,
  pageSize = 20,
  totalPages = 1,
  sortBy = null,
  sortOrder = 'asc',
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onSearchChange,
  searchValue = '',
  isLoading = false,
}) => {
  const [copiedCell, setCopiedCell] = useState(null);

  const handleCopy = (val, key) => {
    if (val === null || val === undefined) return;
    navigator.clipboard.writeText(String(val));
    setCopiedCell(key);
    setTimeout(() => setCopiedCell(null), 1500);
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'numeric':
        return <Hash className="w-3.5 h-3.5 text-blue-500" title="Numeric" />;
      case 'datetime':
        return <Calendar className="w-3.5 h-3.5 text-purple-500" title="Datetime" />;
      case 'boolean':
        return <ToggleLeft className="w-3.5 h-3.5 text-emerald-500" title="Boolean" />;
      case 'categorical':
      case 'text':
      default:
        return <Type className="w-3.5 h-3.5 text-amber-500" title="Categorical / String" />;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
      {/* Table Toolbar */}
      <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search across all columns..."
              value={searchValue}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all w-64 text-slate-800 placeholder-slate-400"
            />
          </div>
          <span className="text-xs text-slate-500">
            Showing <strong className="text-slate-800">{records.length}</strong> of{' '}
            <strong className="text-slate-800">{totalRows}</strong> records
          </span>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-500 flex items-center gap-1.5">
            Rows per page:
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange && onPageSizeChange(Number(e.target.value))}
              className="bg-white border border-slate-200 text-xs rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto relative min-h-[280px]">
        {isLoading && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center z-10">
            <div className="w-7 h-7 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        <table className="w-full text-left text-xs text-slate-700 border-collapse">
          <thead>
            <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-600 uppercase font-semibold tracking-wider text-[11px]">
              <th className="py-3 px-4 w-12 text-slate-400 text-center font-mono">#</th>
              {columns.map((col) => {
                const isSorted = sortBy === col;
                const type = inferredTypes[col] || 'text';
                return (
                  <th
                    key={col}
                    onClick={() => onSortChange && onSortChange(col)}
                    className="py-3 px-4 cursor-pointer hover:bg-slate-200/50 transition-colors select-none whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1.5">
                      {getTypeIcon(type)}
                      <span className="text-slate-800 normal-case font-medium">{col}</span>
                      <span className="text-slate-400 ml-1">
                        {isSorted ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60 hover:opacity-100" />
                        )}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-12 text-center text-slate-400">
                  <HelpCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-medium text-slate-600">No records found</p>
                  <p className="text-[11px] mt-0.5">Try adjusting your search criteria or filters</p>
                </td>
              </tr>
            ) : (
              records.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="hover:bg-blue-50/30 transition-colors group"
                >
                  <td className="py-2.5 px-4 text-center font-mono text-[10px] text-slate-400 border-r border-slate-50">
                    {row._index !== undefined ? row._index + 1 : (page - 1) * pageSize + rIdx + 1}
                  </td>
                  {columns.map((col) => {
                    const val = row[col];
                    const isNull = val === null || val === undefined || val === '';
                    const cellKey = `${rIdx}-${col}`;
                    const isCopied = copiedCell === cellKey;

                    return (
                      <td
                        key={col}
                        onClick={() => handleCopy(val, cellKey)}
                        className={`py-2.5 px-4 font-mono text-xs whitespace-nowrap cursor-pointer transition-colors relative ${
                          isNull ? 'bg-amber-50/40 text-amber-700/80 font-sans italic text-[11px]' : 'text-slate-700'
                        }`}
                        title={isNull ? 'Missing value (null / NaN)' : `Click to copy: ${String(val)}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>
                            {isNull ? (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100/70 text-amber-800">
                                null
                              </span>
                            ) : (
                              String(val)
                            )}
                          </span>
                          {!isNull && (
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-300 hover:text-slate-600">
                              {isCopied ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-3.5 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div>
          Page <strong className="text-slate-800">{page}</strong> of{' '}
          <strong className="text-slate-800">{totalPages}</strong>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onPageChange && onPageChange(page - 1)}
            disabled={page <= 1}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-800 font-semibold text-xs">
            {page}
          </span>

          <button
            onClick={() => onPageChange && onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
