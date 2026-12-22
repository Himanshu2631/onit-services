import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { serviceCatalog } from '../../data/catalog'
import {
  buildSampleBulkCsv,
  MAX_BULK_FILE_BYTES,
  parseCsv,
  triggerCsvDownload,
  validateBulkCsvRows,
} from '../../utils/csv'
import { usePlatform } from '../../context/AppContext'

const BULK_STEPS = ['Upload', 'Validate', 'Confirm', 'Complete']

export default function ClientBulkBooking({ clientId, sites }) {
  const { state, actions } = usePlatform()
  const fileInputRef = useRef(null)
  const batchKeyRef = useRef('')
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState('')
  const [fatalError, setFatalError] = useState('')
  const [rows, setRows] = useState([])
  const [excludedIds, setExcludedIds] = useState(new Set())
  const [importedResult, setImportedResult] = useState(null)

  function parseAndValidateText(csvText, displayName, sizeTag) {
    setImportedResult(null)
    setExcludedIds(new Set())
    setFatalError('')
    setFileName(displayName)
    batchKeyRef.current = `batch-${Date.now()}-${displayName}-${sizeTag}`

    const parsed = parseCsv(String(csvText || ''))
    if (parsed.unclosedQuote) {
      setFatalError('Malformed CSV: unclosed quote detected.')
      setRows([])
      return
    }
    const checked = validateBulkCsvRows({
      headers: parsed.headers,
      records: parsed.records,
      sites,
      serviceCatalog,
      pincodeCoverage: state.pincodeCoverage,
    })
    if (checked.fatalError) {
      setFatalError(checked.fatalError)
      setRows([])
      return
    }
    setRows(checked.rows)
  }

  function processFile(file) {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv') && file.type && !file.type.includes('csv')) {
      setFatalError('Please upload a .csv file.')
      setRows([])
      setFileName('')
      return
    }
    if (file.size > MAX_BULK_FILE_BYTES) {
      setFatalError('File exceeds the 1 MB browser import limit.')
      setRows([])
      setFileName('')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      parseAndValidateText(String(reader.result || ''), file.name, file.size)
    }
    reader.onerror = () => {
      setFatalError('Unable to read the selected file.')
      setRows([])
    }
    reader.readAsText(file)
  }

  // Runs the exact same downloadable sample CSV through the real parser & validator
  function handleTrySampleData() {
    const csv = buildSampleBulkCsv(sites, serviceCatalog)
    parseAndValidateText(csv, 'onit-bulk-booking-sample.csv', csv.length)
  }

  function downloadSample() {
    const csv = buildSampleBulkCsv(sites, serviceCatalog)
    triggerCsvDownload('onit-bulk-booking-sample.csv', csv)
  }

  function resetUpload() {
    setFileName('')
    setRows([])
    setExcludedIds(new Set())
    setFatalError('')
    setImportedResult(null)
    batchKeyRef.current = ''
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const activeRows = rows.filter((r) => !excludedIds.has(r.rowId))
  const validRows = activeRows.filter((r) => r.valid)
  const invalidRows = activeRows.filter((r) => !r.valid)

  function toggleExclude(rowId) {
    setExcludedIds((prev) => {
      const next = new Set(prev)
      if (next.has(rowId)) next.delete(rowId)
      else next.add(rowId)
      return next
    })
  }

  function handleConfirmImport() {
    if (!validRows.length) return
    const key = batchKeyRef.current
    if (state.seenBatchKeys?.includes(key)) {
      setFatalError('This batch has already been imported.')
      return
    }
    actions.bulkCreateClientTickets({
      batchKey: key,
      ownerId: clientId,
      rows: validRows,
    })
    setImportedResult({
      count: validRows.length,
      batchKey: key,
    })
  }

  const matchedBatchSummary =
    importedResult && state.lastBatchResult?.batchKey === importedResult.batchKey
      ? state.lastBatchResult
      : null

  const activeStep = matchedBatchSummary
    ? 3
    : rows.length > 0 && validRows.length > 0 && invalidRows.length === 0
      ? 2
      : rows.length > 0
        ? 1
        : 0

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Bulk Booking</h1>
          <p className="text-sm text-muted mt-1">
            Import multiple service requests from CSV — processed strictly locally in your browser.
          </p>
        </div>
        <button type="button" className="outline-btn b2b-action-btn" onClick={downloadSample}>
          <Download size={15} aria-hidden="true" />
          Download sample CSV
        </button>
      </div>

      {/* Lightweight 4-step progress indicator */}
      <ol className="bulk-stepper" aria-label="Bulk import progress">
        {BULK_STEPS.map((label, idx) => {
          const done = idx < activeStep || matchedBatchSummary
          const current = idx === activeStep && !matchedBatchSummary
          return (
            <li
              key={label}
              className={
                'bulk-step' + (done ? ' is-done' : '') + (current ? ' is-current' : '')
              }
            >
              <span className="bulk-step-dot" aria-hidden="true">
                {done ? <Check size={12} /> : idx + 1}
              </span>
              <span className="bulk-step-label">{label}</span>
            </li>
          )
        })}
      </ol>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={(e) => processFile(e.target.files?.[0])}
      />

      {/* Completed Result Panel */}
      {matchedBatchSummary && (
        <div className="box info-success" role="status">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={22} className="shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-base">
                  {matchedBatchSummary.count} ticket{matchedBatchSummary.count === 1 ? '' : 's'} created
                </strong>
                <p className="text-sm mt-1 tabular-nums">
                  Generated ticket IDs:{' '}
                  {matchedBatchSummary.createdRefs.map((r) => '#' + r).join(', ')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="outline-btn b2b-action-btn" onClick={resetUpload}>
                <RefreshCw size={14} aria-hidden="true" />
                Import another file
              </button>
              <Link to="/client/tickets" className="btn b2b-action-btn">
                View service requests
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Upload Zone OR Compact File Summary */}
      {!matchedBatchSummary && rows.length === 0 && (
        <div
          className={'csv-dropzone' + (dragging ? ' is-dragging' : '')}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            processFile(e.dataTransfer.files?.[0])
          }}
        >
          <span className="symbol" aria-hidden="true">
            <FileSpreadsheet size={24} />
          </span>
          <div>
            <strong>Drop a CSV file here, or browse</strong>
            <p className="text-sm text-muted mt-1">
              Required columns: <code>Site, Service, Pincode, Priority, Issue</code> (max 200 rows · 1 MB)
            </p>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <button
              type="button"
              className="btn b2b-action-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} aria-hidden="true" />
              Browse CSV file
            </button>
            <button
              type="button"
              className="outline-btn b2b-action-btn"
              onClick={handleTrySampleData}
            >
              <Sparkles size={15} aria-hidden="true" />
              Try sample data
            </button>
          </div>
        </div>
      )}

      {!matchedBatchSummary && rows.length > 0 && (
        <div className="bulk-file-summary">
          <div className="flex items-center gap-3 min-w-0">
            <span className="kpi-icon shrink-0" aria-hidden="true">
              <FileSpreadsheet size={18} />
            </span>
            <div className="min-w-0">
              <strong className="block text-sm text-ink truncate">{fileName}</strong>
              <small className="text-xs text-muted tabular-nums">
                {rows.length} record{rows.length === 1 ? '' : 's'} parsed · {validRows.length} valid
                {invalidRows.length > 0 ? ` · ${invalidRows.length} invalid` : ''}
              </small>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="outline-btn b2b-action-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <RefreshCw size={14} aria-hidden="true" />
              Replace file
            </button>
            <button
              type="button"
              className="outline-btn b2b-action-btn text-error-fg"
              onClick={resetUpload}
            >
              <Trash2 size={14} aria-hidden="true" />
              Remove file
            </button>
          </div>
        </div>
      )}

      {fatalError && (
        <div className="info info-error flex items-center gap-2 text-sm" role="alert">
          <AlertTriangle size={17} className="shrink-0" aria-hidden="true" />
          <span>{fatalError}</span>
        </div>
      )}

      {rows.length > 0 && !matchedBatchSummary && (
        <div className="stack">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="badge badge-completed tabular-nums">
                {validRows.length} valid
              </span>
              <span className="badge badge-cancelled tabular-nums">
                {invalidRows.length} invalid
              </span>
              {excludedIds.size > 0 && (
                <span className="badge badge-review tabular-nums">
                  {excludedIds.size} excluded
                </span>
              )}
            </div>
            <button
              type="button"
              className="btn"
              disabled={!validRows.length}
              onClick={handleConfirmImport}
            >
              Confirm import ({validRows.length})
            </button>
          </div>

          <div className="ds-table-wrap">
            <table className="ds-table">
              <thead>
                <tr>
                  <th>Line</th>
                  <th>Site</th>
                  <th>Service</th>
                  <th>PIN</th>
                  <th>Priority</th>
                  <th>Issue</th>
                  <th>Validation</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const excluded = excludedIds.has(r.rowId)
                  return (
                    <tr key={r.rowId} className={excluded ? 'opacity-50' : ''}>
                      <td className="tabular-nums">{r.line}</td>
                      <td>{r.siteName || '—'}</td>
                      <td>{r.serviceName || '—'}</td>
                      <td className="tabular-nums">{r.pincode || '—'}</td>
                      <td>{r.priority || '—'}</td>
                      <td className="max-w-[220px] truncate">{r.issue || '—'}</td>
                      <td>
                        {excluded ? (
                          <span className="badge badge-review">Excluded</span>
                        ) : r.valid ? (
                          <span className="badge badge-completed">Valid</span>
                        ) : (
                          <div className="text-xs text-error-fg font-bold">
                            {r.errors.join(' ')}
                          </div>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="action text-xs inline-flex items-center gap-1"
                          onClick={() => toggleExclude(r.rowId)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          {excluded ? 'Restore' : 'Exclude'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
