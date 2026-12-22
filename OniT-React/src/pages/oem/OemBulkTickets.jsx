import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react'
import { MAX_BULK_FILE_BYTES, parseCsv, triggerCsvDownload } from '../../utils/csv'
import { buildSampleOemBulkCsv, validateOemBulkRows } from '../../utils/oemCsv'
import { usePlatform } from '../../context/AppContext'

export default function OemBulkTickets({ oemId, products, units }) {
  const { state, actions } = usePlatform()
  const fileRef = useRef(null)
  const batchKeyRef = useRef('')
  const [fileName, setFileName] = useState('')
  const [fatalError, setFatalError] = useState('')
  const [rows, setRows] = useState([])
  const [excluded, setExcluded] = useState(new Set())
  const [importedKey, setImportedKey] = useState('')

  function processFile(file) {
    if (!file) return
    setFatalError(''); setExcluded(new Set()); setImportedKey('')
    if (file.size > MAX_BULK_FILE_BYTES) {
      setFatalError('File exceeds 1 MB limit.'); setRows([]); return
    }
    setFileName(file.name)
    batchKeyRef.current = `oem-batch-${Date.now()}-${file.name}-${file.size}`
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result || ''))
      if (parsed.unclosedQuote) { setFatalError('Malformed CSV: unclosed quote.'); setRows([]); return }
      const checked = validateOemBulkRows({
        headers: parsed.headers,
        records: parsed.records,
        products,
        units,
        pincodeCoverage: state.pincodeCoverage,
      })
      if (checked.fatalError) { setFatalError(checked.fatalError); setRows([]); return }
      setRows(checked.rows)
    }
    reader.readAsText(file)
  }

  const active = rows.filter((r) => !excluded.has(r.rowId))
  const validRows = active.filter((r) => r.valid)
  const invalidRows = active.filter((r) => !r.valid)
  const result = importedKey && state.lastBatchResult?.batchKey === importedKey ? state.lastBatchResult : null

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Bulk Tickets</h1>
          <small>Reuses Stage 7 RFC-4180 CSV parser — processed locally in your browser.</small>
        </div>
        <button type="button" className="outline-btn b2b-action-btn" onClick={() => triggerCsvDownload('onit-oem-bulk-sample.csv', buildSampleOemBulkCsv(products, units))}>
          <Download size={14} /> Download sample CSV
        </button>
      </div>

      {result && (
        <div className="box info-success" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
              <div>
                <strong>{result.count} OEM tickets created</strong>
                <p className="text-sm tabular-nums">{result.createdRefs.map((r) => '#' + r).join(', ')}</p>
              </div>
            </div>
            <Link to="/oem/tickets" className="btn b2b-action-btn">View Tickets</Link>
          </div>
        </div>
      )}

      <div className="csv-dropzone">
        <span className="symbol"><FileSpreadsheet size={24} /></span>
        <div>
          <strong>Upload OEM bulk ticket CSV</strong>
          <p className="text-xs text-muted mt-1">Columns: <code>Model, SerialNumber, PurchaseDate, ServiceType, Customer, Pincode, Address, Priority, Issue</code></p>
        </div>
        <button type="button" className="btn b2b-action-btn" onClick={() => fileRef.current?.click()}>
          <Upload size={14} /> Browse CSV file
        </button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => processFile(e.target.files?.[0])} />
        {fileName && <small>Loaded: {fileName}</small>}
      </div>

      {fatalError && (
        <div className="info info-error flex items-center gap-2 text-sm" role="alert">
          <AlertTriangle size={16} /> {fatalError}
        </div>
      )}

      {rows.length > 0 && !result && (
        <div className="stack">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <span className="badge badge-completed tabular-nums">{validRows.length} valid</span>
              <span className="badge badge-cancelled tabular-nums">{invalidRows.length} invalid</span>
            </div>
            <button
              type="button"
              className="btn"
              disabled={!validRows.length}
              onClick={() => {
                if (state.seenBatchKeys?.includes(batchKeyRef.current)) { setFatalError('Batch already imported.'); return }
                actions.bulkCreateOemTickets({ batchKey: batchKeyRef.current, ownerId: oemId, rows: validRows })
                setImportedKey(batchKeyRef.current)
              }}
            >
              Confirm import ({validRows.length})
            </button>
          </div>

          <div className="ds-table-wrap">
            <table className="ds-table">
              <thead>
                <tr><th>Line</th><th>Model</th><th>Serial</th><th>Type</th><th>PIN</th><th>Warranty</th><th>Validation</th><th>Action</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const isEx = excluded.has(r.rowId)
                  return (
                    <tr key={r.rowId} className={isEx ? 'opacity-50' : ''}>
                      <td className="tabular-nums">{r.line}</td>
                      <td>{r.modelInput}</td>
                      <td className="tabular-nums">{r.serialNumber}</td>
                      <td>{r.serviceType}</td>
                      <td className="tabular-nums">{r.pincode}</td>
                      <td>{r.warrantyStatus.replaceAll('_', ' ')}</td>
                      <td>{isEx ? <span className="badge badge-review">Excluded</span> : r.valid ? <span className="badge badge-completed">Valid</span> : <span className="text-xs text-error-fg font-bold">{r.errors.join(' ')}</span>}</td>
                      <td>
                        <button type="button" className="action text-xs inline-flex items-center gap-1" onClick={() => setExcluded((prev) => { const n = new Set(prev); if (n.has(r.rowId)) n.delete(r.rowId); else n.add(r.rowId); return n })}>
                          <Trash2 size={12} /> {isEx ? 'Restore' : 'Exclude'}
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
