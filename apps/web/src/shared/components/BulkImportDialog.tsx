import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Tabs,
  Tab,
  Alert,
  LinearProgress,
  FormControlLabel,
  RadioGroup,
  Radio,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Download as DownloadIcon,
  Close as CloseIcon,
  CheckCircle as SuccessIcon,
  DeleteSweep as CleanIcon,
} from '@mui/icons-material';
import { brandColors } from '../../core/theme/theme';
import api from '../../core/api/client';

interface BulkImportDialogProps {
  open: boolean;
  onClose: () => void;
  defaultEntity?: 'contacts' | 'companies' | 'deals';
  onImportSuccess?: () => void;
}

export const BulkImportDialog: React.FC<BulkImportDialogProps> = ({
  open,
  onClose,
  defaultEntity = 'contacts',
  onImportSuccess,
}) => {
  const [activeTab, setActiveTab] = useState(0); // 0: Import via CSV File, 1: Clean / Reset Workspace
  const [entityType, setEntityType] = useState<'contacts' | 'companies' | 'deals'>(defaultEntity);
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'update'>('skip');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [importResult, setImportResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);

  const cancelOngoingImport = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsProcessing(false);
    setProgress(0);
  };

  const handleClose = () => {
    cancelOngoingImport();
    onClose();
  };

  useEffect(() => {
    if (open) {
      setEntityType(defaultEntity);
    } else {
      cancelOngoingImport();
    }
  }, [open, defaultEntity]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  // Handle CSV / Excel file selection and parsing
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    // Validate file type — only CSV and Excel allowed
    const ext = selected.name.split('.').pop()?.toLowerCase();
    const allowedExts = ['csv', 'xlsx', 'xls'];
    if (!ext || !allowedExts.includes(ext)) {
      setErrorMessage(
        'Invalid file type. Only CSV or Excel files (.csv, .xlsx, .xls) are supported. PDF, PNG, JPEG and other formats are not accepted.'
      );
      return;
    }

    setFile(selected);
    setErrorMessage('');
    setImportResult(null);
    setParsedData([]);
    setHeaders([]);

    if (ext === 'csv') {
      // CSV: read as plain text
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const text = event.target?.result as string;
          const rows = text
            .split(/\r?\n/)
            .map((r) => r.trim())
            .filter((r) => r.length > 0);

          if (rows.length < 2) {
            setErrorMessage('CSV file must have a header row and at least one data row.');
            return;
          }

          const rawHeaders = rows[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
          setHeaders(rawHeaders);

          const items: any[] = [];
          for (let i = 1; i < rows.length; i++) {
            const cols = rows[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
            const obj: any = {};
            rawHeaders.forEach((h, idx) => {
              obj[h] = cols[idx] || '';
            });
            items.push(obj);
          }
          setParsedData(items);
        } catch {
          setErrorMessage('Failed to parse CSV file. Please ensure it is comma-separated.');
        }
      };
      reader.readAsText(selected);
    } else {
      // Excel (.xlsx / .xls): parse binary via SheetJS
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const buffer = event.target?.result as ArrayBuffer;
          const data = new Uint8Array(buffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

          if (jsonData.length < 2) {
            setErrorMessage('Excel file must have a header row and at least one data row.');
            return;
          }

          const rawHeaders = (jsonData[0] as any[]).map((h) => String(h ?? '').trim());
          setHeaders(rawHeaders);

          const items: any[] = [];
          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i] as any[];
            if (!row || row.every((cell) => cell === '' || cell == null)) continue;
            const obj: any = {};
            rawHeaders.forEach((h, idx) => {
              obj[h] = row[idx] !== undefined && row[idx] !== null ? String(row[idx]) : '';
            });
            items.push(obj);
          }
          setParsedData(items);
        } catch {
          setErrorMessage('Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.');
        }
      };
      reader.readAsArrayBuffer(selected);
    }
  };

  // Execute Bulk Import
  const handleExecuteImport = async (dataToImport: any[]) => {
    if (!dataToImport || dataToImport.length === 0) {
      setErrorMessage('No records to import.');
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsProcessing(true);
    setProgress(30);
    setErrorMessage('');
    setImportResult(null);

    try {
      const res = await api.post(
        '/import/bulk',
        {
          entityType,
          records: dataToImport,
          options: {
            duplicateStrategy,
            autoLink: true,
          },
        },
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;
      abortControllerRef.current = null;
      setIsProcessing(false);
      setProgress(100);
      setImportResult(res.data);
      window.dispatchEvent(new CustomEvent('crm:data-imported', { detail: { entityType } }));
      if (onImportSuccess) onImportSuccess();
      if (res.data?.success !== false) {
        setFile(null);
        setParsedData([]);
        setHeaders([]);
        setImportResult(null);
        onClose();
      }
    } catch (err: any) {
      if (controller.signal.aborted || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      console.error('Import failed:', err);
      setErrorMessage(err.response?.data?.error || err.message || 'Bulk import failed. Please check file format.');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsProcessing(false);
      }
    }
  };

  // Download CSV template
  const handleDownloadTemplate = () => {
    let csvContent = '';
    let filename = '';

    if (entityType === 'contacts') {
      csvContent = 'firstName,lastName,email,phone,jobTitle,companyName,lifecycleStage,source\n';
      csvContent += 'Aarav,Sharma,aarav.sharma@example.com,+91-9820011223,CTO,Acme Corp,Qualified,Website\n';
      filename = 'contacts_import_template.csv';
    } else if (entityType === 'companies') {
      csvContent = 'name,domain,industry,size,phone,city,country,annualRevenue\n';
      csvContent += 'Acme Corp,acme.com,Technology,50-200,+91-80-28520261,Bengaluru,India,25000000\n';
      filename = 'companies_import_template.csv';
    } else if (entityType === 'deals') {
      csvContent = 'name,amount,currency,stageId,companyName,expectedClose,source\n';
      csvContent += 'Platform Licensing 2026,450000,INR,proposal_sent,Acme Corp,2026-12-15,Website\n';
      filename = 'deals_import_template.csv';
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reset / Clean all workspace records
  const handleCleanWorkspace = async (target: string) => {
    if (!window.confirm(`Are you sure you want to clean and wipe ${target === 'all' ? 'ALL records (Deals, Contacts, Companies, Activities)' : target}? This keeps your database pristine.`)) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');
    try {
      await api.post('/import/clean-workspace', { target });
      setImportResult({ message: `Cleaned ${target} successfully` });
      window.dispatchEvent(new CustomEvent('crm:data-imported', { detail: { entityType: target } }));
      if (onImportSuccess) onImportSuccess();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || 'Failed to clean workspace');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <UploadIcon sx={{ color: brandColors.electricViolet }} />
          <Typography variant="h6" fontWeight={700} color={brandColors.midnight}>
            Data Import & Management
          </Typography>
        </Box>
        <IconButton size="small" onClick={handleClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
        <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
          <Tab label="Import via CSV / Excel" sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.85rem' }} />
          <Tab label="Clean / Reset Workspace" sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.85rem', color: '#DC2626' }} />
        </Tabs>
      </Box>

      <DialogContent sx={{ p: 3 }}>
        {/* Entity Selector Header */}
        {activeTab === 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
              Target CRM Entity:
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {(['contacts', 'companies', 'deals'] as const).map((e) => (
                <Chip
                  key={e}
                  label={e.toUpperCase()}
                  clickable
                  onClick={() => {
                    setEntityType(e);
                    setParsedData([]);
                    setFile(null);
                    setImportResult(null);
                  }}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    bgcolor: entityType === e ? brandColors.electricViolet : '#F3F4F6',
                    color: entityType === e ? '#FFFFFF' : brandColors.midnight,
                    '&:hover': {
                      bgcolor: entityType === e ? brandColors.electricViolet : '#E5E7EB',
                    },
                  }}
                />
              ))}
            </Box>
          </Box>
        )}

        {errorMessage && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errorMessage}
          </Alert>
        )}

        {/* Import / Operation Results Banner (always visible near top) */}
        {importResult && (
          <Box
            sx={{
              mb: 2,
              p: 2,
              bgcolor: importResult.errorsCount > 0 && importResult.successCount === 0 && importResult.updatedCount === 0 ? '#FEF2F2' : '#F0FDF4',
              border: importResult.errorsCount > 0 && importResult.successCount === 0 && importResult.updatedCount === 0 ? '1px solid #FECACA' : '1px solid #BBF7D0',
              borderRadius: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <SuccessIcon
                sx={{
                  color: importResult.errorsCount > 0 && importResult.successCount === 0 && importResult.updatedCount === 0 ? '#DC2626' : '#16A34A',
                  fontSize: 20,
                }}
              />
              <Typography
                variant="subtitle2"
                fontWeight={700}
                color={importResult.errorsCount > 0 && importResult.successCount === 0 && importResult.updatedCount === 0 ? '#991B1B' : '#166534'}
              >
                {importResult.message || 'Operation Completed Successfully!'}
              </Typography>
            </Box>
            {importResult.totalProcessed !== undefined && (
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem' }}>
                Processed <strong>{importResult.totalProcessed}</strong> records: <strong>{importResult.successCount}</strong> imported, <strong>{importResult.updatedCount || 0}</strong> updated, <strong>{importResult.skippedCount || 0}</strong> skipped duplicates
                {importResult.errorsCount > 0 ? `, ${importResult.errorsCount} failed` : ''}.
              </Typography>
            )}
            {importResult.errors?.length > 0 && (
              <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.5 }}>
                First error (row {importResult.errors[0].index + 1}): {importResult.errors[0].reason}
              </Typography>
            )}
          </Box>
        )}

        {/* TAB 0: CSV Upload */}
        {activeTab === 0 && (
          <Box>
            <Box
              sx={{
                border: `2px dashed ${brandColors.pastelLilac}`,
                borderRadius: 2,
                p: 3,
                textAlign: 'center',
                bgcolor: '#FAF8FD',
                mb: 2,
                cursor: 'pointer',
              }}
              onClick={() => document.getElementById('csv-file-input')?.click()}
            >
              <input
                id="csv-file-input"
                type="file"
                accept=".csv,.xlsx,.xls"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <UploadIcon sx={{ fontSize: 36, color: brandColors.electricViolet, mb: 1 }} />
              <Typography variant="subtitle2" fontWeight={600} color={brandColors.midnight}>
                {file ? file.name : 'Click to browse or drag & drop your file'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Upload a CSV or Excel file (.csv, .xlsx, .xls) — PDF, PNG & other formats not accepted
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Button
                size="small"
                startIcon={<DownloadIcon fontSize="small" />}
                onClick={handleDownloadTemplate}
                sx={{ textTransform: 'none', color: brandColors.electricViolet, fontSize: '0.78rem' }}
              >
                Download Sample {entityType} Template (.csv)
              </Button>

              <RadioGroup
                row
                value={duplicateStrategy}
                onChange={(e) => setDuplicateStrategy(e.target.value as any)}
              >
                <FormControlLabel
                  value="skip"
                  control={<Radio size="small" />}
                  label={<Typography variant="caption">Skip duplicates</Typography>}
                />
                <FormControlLabel
                  value="update"
                  control={<Radio size="small" />}
                  label={<Typography variant="caption">Update existing</Typography>}
                />
              </RadioGroup>
            </Box>

            {/* Parsed Preview Table */}
            {parsedData.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="caption" fontWeight={700} color={brandColors.royalIndigo}>
                  Previewing first 4 of {parsedData.length} records ready to import:
                </Typography>
                <TableContainer component={Paper} sx={{ mt: 1, maxHeight: 180, border: '1px solid #ECE4F7' }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: brandColors.tintMist }}>
                      <TableRow>
                        {headers.slice(0, 6).map((h) => (
                          <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.72rem' }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {parsedData.slice(0, 4).map((row, idx) => (
                        <TableRow key={idx}>
                          {headers.slice(0, 6).map((h) => (
                            <TableCell key={h} sx={{ fontSize: '0.72rem' }}>
                              {row[h]}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Box>
        )}

        {/* TAB 1: Clean / Reset Workspace */}
        {activeTab === 1 && (
          <Box sx={{ py: 1 }}>
            <Alert severity="warning" sx={{ mb: 3 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                Keep Database Pristine & Clean
              </Typography>
              <Typography variant="caption">
                Instantly wipe all test data to restore an empty workspace.
              </Typography>
            </Alert>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, border: '1px solid #ECE4F7', borderRadius: 2 }}>
                <Box>
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    Wipe Deals & Opportunities
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Deletes all deals from your pipeline
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  onClick={() => handleCleanWorkspace('deals')}
                  disabled={isProcessing}
                  sx={{ textTransform: 'none', fontSize: '0.78rem' }}
                >
                  Clear Deals
                </Button>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, border: '1px solid #ECE4F7', borderRadius: 2 }}>
                <Box>
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    Wipe Contacts & Leads
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Deletes all contacts from your address book
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  onClick={() => handleCleanWorkspace('contacts')}
                  disabled={isProcessing}
                  sx={{ textTransform: 'none', fontSize: '0.78rem' }}
                >
                  Clear Contacts
                </Button>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, border: '1px solid #ECE4F7', borderRadius: 2 }}>
                <Box>
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    Wipe Companies & Accounts
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Deletes all companies from your workspace
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  onClick={() => handleCleanWorkspace('companies')}
                  disabled={isProcessing}
                  sx={{ textTransform: 'none', fontSize: '0.78rem' }}
                >
                  Clear Companies
                </Button>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, border: '1px solid #ECE4F7', borderRadius: 2 }}>
                <Box>
                  <Typography variant="body2" fontWeight={600} color={brandColors.midnight}>
                    Wipe Everything (Deals, Contacts, Companies, Activities)
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Completely resets your CRM workspace to a pristine zero-state
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="contained"
                  color="error"
                  startIcon={<CleanIcon />}
                  onClick={() => handleCleanWorkspace('all')}
                  disabled={isProcessing}
                  sx={{ textTransform: 'none', fontSize: '0.78rem' }}
                >
                  Wipe All Records
                </Button>
              </Box>
            </Box>
          </Box>
        )}

        {/* Progress Bar */}
        {isProcessing && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="caption" color="text.secondary">
              Processing records in high-performance batches... {progress}%
            </Typography>
            <LinearProgress sx={{ mt: 0.5, borderRadius: 1 }} />
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid #ECE4F7' }}>
        <Button onClick={handleClose} sx={{ color: 'text.secondary', textTransform: 'none' }}>
          {isProcessing ? 'Cancel & Close' : 'Close'}
        </Button>
        {activeTab === 0 && (
          <Button
            variant="contained"
            disabled={parsedData.length === 0 || isProcessing}
            onClick={() => handleExecuteImport(parsedData)}
            sx={{
              bgcolor: brandColors.electricViolet,
              textTransform: 'none',
              fontWeight: 600,
              px: 3,
            }}
          >
            Import {parsedData.length} Records
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};
