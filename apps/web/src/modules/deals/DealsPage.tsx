import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  CircularProgress,
  IconButton,
  Tooltip,
  ToggleButtonGroup,
  ToggleButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Divider,
  Menu,
  Alert,
  InputBase,
  Collapse,
} from '@mui/material';
import {
  Add as AddIcon,
  ViewKanban as KanbanIcon,
  TableRows as TableIcon,
  Person as PersonIcon,
  MoreHoriz as MoreIcon,
  CalendarToday as CalendarIcon,
  ChevronLeft as CollapseIcon,
  ChevronRight as ExpandIcon,
  KeyboardArrowDown as ArrowDownIcon,
  KeyboardArrowUp as ArrowUpIcon,
  FilterList as FilterIcon,
  Check as CheckIcon,
  CloudUpload as UploadIcon,
  ArrowForward as MoveIcon,
  Search as SearchIcon,
  AutoAwesome as TemplateIcon,
  ArrowBack as BackIcon,
  FilterAltOutlined as FunnelIcon,
  DeleteOutline as DeleteIcon,
  VisibilityOutlined as ViewIcon,
  EditOutlined as EditIcon,
  ArrowUpward as MoveUpIcon,
  ArrowDownward as MoveDownIcon,
} from '@mui/icons-material';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { formatCurrency as formatCurrencyValue } from '../../core/utils/currency';
import { BulkImportDialog } from '../../shared/components/BulkImportDialog';
import { PIPELINE_TEMPLATES, PipelineTemplate } from './pipelineTemplates';

export const DealsPage: React.FC = () => {
  const { workspace } = useAuth();

  const [deals, setDeals] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [importOpen, setImportOpen] = useState(false);

  // Pipelines state from API
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [activePipeline, setActivePipeline] = useState<any>(null);

  // Bigin-style collapsible sub-pipeline sidebar
  const [pipelineRailOpen, setPipelineRailOpen] = useState(true);

  // Template Mode & Cloner State
  const [templateMode, setTemplateMode] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<PipelineTemplate>(
    PIPELINE_TEMPLATES.find((t) => t.id === 'employee-onboarding') || PIPELINE_TEMPLATES[0]
  );
  const [templateSearch, setTemplateSearch] = useState('');
  const [teamsExpanded, setTeamsExpanded] = useState(true);
  const [industriesExpanded, setIndustriesExpanded] = useState(true);
  const [cloningLoading, setCloningLoading] = useState(false);
  const [cloningSuccessMsg, setCloningSuccessMsg] = useState('');
  const [previewOverlayOpen, setPreviewOverlayOpen] = useState(true);

  // Filters & Sorting (Bigin-style)
  const [filterMode, setFilterMode] = useState<'all' | 'open' | 'won' | 'lost'>('all');
  const [filterAnchorEl, setFilterAnchorEl] = useState<null | HTMLElement>(null);
  const [sortBy, setSortBy] = useState<'created' | 'amount' | 'closeDate'>('created');
  const [sortAnchorEl, setSortAnchorEl] = useState<null | HTMLElement>(null);

  // Add deal modal
  const [addOpen, setAddOpen] = useState(false);
  const [dealName, setDealName] = useState('');
  const [amount, setAmount] = useState('');
  const [stageId, setStageId] = useState('new');
  const [companyId, setCompanyId] = useState('');
  const [expectedClose, setExpectedClose] = useState('');
  const [companies, setCompanies] = useState<any[]>([]);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Stage move gating dialog
  const [moveOpen, setMoveOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<any>(null);
  const [targetStage, setTargetStage] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [gatingCloseDate, setGatingCloseDate] = useState('');
  const [moveError, setMoveError] = useState<string | null>(null);

  // Drag & drop state
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  useEffect(() => {
    fetchPipelines();
    fetchDeals();
    fetchCompanies();
  }, []);

  useEffect(() => {
    const onImported = () => {
      fetchDeals();
      fetchCompanies();
    };
    window.addEventListener('crm:data-imported', onImported);
    return () => window.removeEventListener('crm:data-imported', onImported);
  }, []);

  const fetchPipelines = async () => {
    try {
      const res = await api.get('/deals/pipelines');
      const list = res.data.pipelines || [];
      setPipelines(list);
      if (list.length > 0 && !activePipeline) {
        const def = list.find((p: any) => p.isDefault) || list[0];
        setActivePipeline(def);
      }
    } catch (err) {
      console.error('Failed to load pipelines:', err);
    }
  };

  const fetchDeals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/deals');
      setDeals(res.data.deals || []);
      setMetrics(res.data.metrics || null);
    } catch (err) {
      console.error('Failed to load deals:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/companies?limit=100');
      setCompanies(res.data.companies || []);
    } catch (err) {
      console.error('Failed to load companies:', err);
    }
  };

  // Cloner action: Apply & Clone template (blocks duplicates)
  const handleUseTemplate = async (tmpl: PipelineTemplate) => {
    const existing = pipelines.find((p) => p.name.toLowerCase() === tmpl.name.toLowerCase());
    if (existing) {
      setActivePipeline(existing);
      setTemplateMode(false);
      setCloningSuccessMsg(`"${tmpl.name}" is already in Team Pipelines (duplicates are not allowed).`);
      setTimeout(() => setCloningSuccessMsg(''), 4000);
      return;
    }

    setCloningLoading(true);
    try {
      const res = await api.post('/deals/pipelines', {
        name: tmpl.name,
        stages: tmpl.stages,
        isDefault: true,
      });

      const newPipeline = res.data.pipeline;
      setPipelines((prev) => {
        const filtered = prev.filter(
          (p) => (p._id || p.id) !== (newPipeline._id || newPipeline.id) && p.name.toLowerCase() !== newPipeline.name.toLowerCase()
        );
        return [newPipeline, ...filtered];
      });
      setActivePipeline(newPipeline);
      setTemplateMode(false);
      setCloningSuccessMsg(`Template "${tmpl.name}" successfully applied to your workspace!`);
      setTimeout(() => setCloningSuccessMsg(''), 4000);
      fetchDeals();
    } catch (err: any) {
      if (err.response?.status === 409 && err.response?.data?.pipeline) {
        setActivePipeline(err.response.data.pipeline);
        setTemplateMode(false);
        setCloningSuccessMsg(err.response.data.error);
        setTimeout(() => setCloningSuccessMsg(''), 4000);
      } else {
        console.error('Failed to clone template:', err);
      }
    } finally {
      setCloningLoading(false);
    }
  };

  const handleDeletePipeline = async (pipelineId: string, pipelineName?: string) => {
    if (pipelines.length <= 1) return;
    try {
      await api.delete(`/deals/pipelines/${pipelineId}`);
      const remaining = pipelines.filter((p) => (p._id || p.id) !== pipelineId);
      setPipelines(remaining);
      if ((activePipeline?._id || activePipeline?.id) === pipelineId && remaining.length > 0) {
        setActivePipeline(remaining[0]);
      }
      setCloningSuccessMsg(`Removed pipeline "${pipelineName || 'selected'}" from workspace.`);
      setTimeout(() => setCloningSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Failed to delete pipeline:', err);
    }
  };

  // Edit Pipeline & Stages modal state (persisted in sessionStorage across module/tab switches)
  const PIPELINE_DRAFT_KEY = 'crm:pipeline_edit_draft';
  const loadDraft = () => {
    try {
      const raw = sessionStorage.getItem(PIPELINE_DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const initialDraft = loadDraft();

  const [editPipelineOpen, setEditPipelineOpen] = useState<boolean>(Boolean(initialDraft?.open));
  const [editingPipelineId, setEditingPipelineId] = useState<string | null>(initialDraft?.editingPipelineId ?? null);
  const [editPipelineName, setEditPipelineName] = useState<string>(initialDraft?.name ?? '');
  const [editStages, setEditStages] = useState<Array<{ id: string; name: string; probability: number | ''; color?: string }>>(
    Array.isArray(initialDraft?.stages) ? initialDraft.stages : []
  );
  const [editPipelineError, setEditPipelineError] = useState<string | null>(null);
  const [editPipelineLoading, setEditPipelineLoading] = useState(false);

  useEffect(() => {
    try {
      if (editPipelineOpen) {
        sessionStorage.setItem(
          PIPELINE_DRAFT_KEY,
          JSON.stringify({
            open: true,
            editingPipelineId,
            name: editPipelineName,
            stages: editStages,
          })
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [editPipelineOpen, editingPipelineId, editPipelineName, editStages]);

  const handleCancelPipelineEdit = () => {
    try {
      sessionStorage.removeItem(PIPELINE_DRAFT_KEY);
    } catch {
      // Ignore
    }
    setEditPipelineOpen(false);
    setEditPipelineError(null);
  };

  const handleOpenEditPipeline = (pipeline: any) => {
    setEditingPipelineId(pipeline._id || pipeline.id);
    setEditPipelineName(pipeline.name || '');
    setEditStages(
      (pipeline.stages || []).map((s: any, idx: number) => ({
        id: s.id || `stage_${idx + 1}`,
        name: s.name || `Stage ${idx + 1}`,
        probability: s.probability ?? 50,
        color: s.color,
      }))
    );
    setEditPipelineError(null);
    setEditPipelineOpen(true);
  };

  const handleOpenCustomizeTemplate = (tmpl: PipelineTemplate) => {
    setEditingPipelineId(null);
    setEditPipelineName(tmpl.name);
    setEditStages(
      tmpl.stages.map((s: any, idx: number) => ({
        id: s.id || `stage_${idx + 1}`,
        name: s.name,
        probability: s.probability ?? 50,
        color: s.color,
      }))
    );
    setEditPipelineError(null);
    setEditPipelineOpen(true);
  };

  const handleMoveEditStage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= editStages.length) return;
    setEditStages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSavePipelineEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = editPipelineName.trim();
    if (!trimmedName) {
      setEditPipelineError('Pipeline name is required.');
      return;
    }
    const validStages = editStages
      .map((s, idx) => ({
        ...s,
        name: s.name.trim(),
        id: s.id || `stage_${idx + 1}`,
        probability: s.probability === '' ? 0 : Number(s.probability),
      }))
      .filter((s) => s.name.length > 0);

    if (validStages.length < 2) {
      setEditPipelineError('Please keep at least 2 stages in the pipeline.');
      return;
    }

    setEditPipelineLoading(true);
    setEditPipelineError(null);
    try {
      if (editingPipelineId) {
        const res = await api.patch(`/deals/pipelines/${editingPipelineId}`, {
          name: trimmedName,
          stages: validStages,
        });
        const updated = res.data.pipeline;
        setPipelines((prev) => prev.map((p) => ((p._id || p.id) === editingPipelineId ? updated : p)));
        if ((activePipeline?._id || activePipeline?.id) === editingPipelineId) {
          setActivePipeline(updated);
        }
        setCloningSuccessMsg(`Updated pipeline "${updated.name}".`);
      } else {
        const res = await api.post('/deals/pipelines', {
          name: trimmedName,
          stages: validStages,
          isDefault: false,
        });
        const created = res.data.pipeline;
        setPipelines((prev) => [...prev, created]);
        setActivePipeline(created);
        setTemplateMode(false);
        setCloningSuccessMsg(`Created pipeline "${created.name}" from template.`);
      }
      try {
        sessionStorage.removeItem(PIPELINE_DRAFT_KEY);
      } catch {
        // Ignore
      }
      setEditPipelineOpen(false);
      setTimeout(() => setCloningSuccessMsg(''), 4000);
    } catch (err: any) {
      setEditPipelineError(err.response?.data?.error || 'Failed to save pipeline changes.');
    } finally {
      setEditPipelineLoading(false);
    }
  };

  const handleOpenAddForStage = (stId: string) => {
    setStageId(stId);
    setDealName('');
    setAmount('');
    setCompanyId('');
    setExpectedClose('');
    setAddError(null);
    setAddOpen(true);
  };

  const handleAddDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAddLoading(true);

    try {
      await api.post('/deals', {
        name: dealName,
        amount: Number(amount),
        currency: workspace?.currency || 'INR',
        stageId,
        companyId: companyId || undefined,
        expectedClose: expectedClose || undefined,
      });

      setAddOpen(false);
      setDealName('');
      setAmount('');
      setCompanyId('');
      setExpectedClose('');
      fetchDeals();
    } catch (err: any) {
      setAddError(err.response?.data?.error || 'Failed to create deal');
    } finally {
      setAddLoading(false);
    }
  };

  const handleOpenMove = (deal: any, toStage: string) => {
    setSelectedDeal(deal);
    setTargetStage(toStage);
    setMoveError(null);
    setLostReason('');
    setGatingCloseDate(deal.expectedClose ? deal.expectedClose.split('T')[0] : '');

    if (toStage === 'lost' || (toStage === 'proposal_sent' && !deal.expectedClose)) {
      setMoveOpen(true);
    } else {
      executeMove(deal.id, toStage);
    }
  };

  const executeMove = async (id: string, stage: string, reason?: string, closeDate?: string) => {
    const previousDeals = deals;
    setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, stageId: stage } : d)));
    try {
      await api.patch(`/deals/${id}/stage`, {
        stageId: stage,
        lostReason: reason,
        expectedClose: closeDate,
      });
      setMoveOpen(false);
      fetchDeals();
    } catch (err: any) {
      setDeals(previousDeals);
      setMoveError(err.response?.data?.error || 'Failed to update stage');
    }
  };

  const formatCurrency = (val: number) => formatCurrencyValue(val, workspace?.currency);

  // Current active stages (from active pipeline or fallback)
  const currentStages = activePipeline?.stages?.map((s: any) => ({
    id: s.id,
    name: s.name,
    color: s.color || brandColors.electricViolet,
    type:
      s.type ||
      (s.id === 'won' || /won|paid|complete|hired|placed|enrolled/i.test(s.name || '')
        ? 'won'
        : s.id === 'lost' || /lost|drop|reject|cancel/i.test(s.name || '')
        ? 'lost'
        : 'open'),
  })) || [
    { id: 'new', name: 'Qualification', color: '#6A2FC8', type: 'open' },
    { id: 'contacted', name: 'Needs Analysis', color: '#2563EB', type: 'open' },
    { id: 'meeting', name: 'Proposal / Price Quote', color: '#0284C7', type: 'open' },
    { id: 'proposal_sent', name: 'Negotiation / Review', color: '#D97706', type: 'open' },
    { id: 'won', name: 'Closed Won', color: '#16A34A', type: 'won' },
    { id: 'lost', name: 'Closed Lost', color: '#DC2626', type: 'lost' },
  ];

  const wonStageIds = new Set<string>(
    currentStages.filter((s: any) => s.type === 'won' || s.id === 'won').map((s: any) => s.id)
  );
  const lostStageIds = new Set<string>(
    currentStages.filter((s: any) => s.type === 'lost' || s.id === 'lost').map((s: any) => s.id)
  );

  // Visible Kanban columns based on filterMode
  const visibleStages = currentStages.filter((s: any) => {
    if (filterMode === 'open') return !wonStageIds.has(s.id) && !lostStageIds.has(s.id);
    if (filterMode === 'won') return wonStageIds.has(s.id);
    if (filterMode === 'lost') return lostStageIds.has(s.id);
    return true;
  });

  const activeStageIds = new Set<string>(currentStages.map((s: any) => s.id));

  // Filtered Deals (scoped to active pipeline stages + filterMode)
  const filteredDeals = deals.filter((d) => {
    if (!activeStageIds.has(d.stageId)) return false;
    if (filterMode === 'open') return !wonStageIds.has(d.stageId) && !lostStageIds.has(d.stageId);
    if (filterMode === 'won') return wonStageIds.has(d.stageId);
    if (filterMode === 'lost') return lostStageIds.has(d.stageId);
    return true;
  }).sort((a, b) => {
    if (sortBy === 'amount') return (b.amount || 0) - (a.amount || 0);
    if (sortBy === 'closeDate') return new Date(a.expectedClose || 0).getTime() - new Date(b.expectedClose || 0).getTime();
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  const filteredTotal = filteredDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);

  // Filtered Templates by search query
  const teamTemplates = PIPELINE_TEMPLATES.filter(
    (t) => t.category === 'teams' && t.name.toLowerCase().includes(templateSearch.toLowerCase())
  );
  const industryTemplates = PIPELINE_TEMPLATES.filter(
    (t) => t.category === 'industries' && t.name.toLowerCase().includes(templateSearch.toLowerCase())
  );

  return (
    <Box sx={{ display: 'flex', width: '100%', height: 'calc(100vh - 66px)', overflow: 'hidden' }}>
      {/* ============================================================== */}
      {/* BIGIN-STYLE SUB-SIDEBAR (Pipelines & Use a Template)           */}
      {/* ============================================================== */}
      <Box
        sx={{
          width: pipelineRailOpen ? (templateMode ? 240 : 215) : 0,
          transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          bgcolor: templateMode ? '#0F172A' : '#FFFFFF',
          color: templateMode ? '#FFFFFF' : brandColors.midnight,
          borderRight: pipelineRailOpen ? '1px solid #ECE4F7' : 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {/* NORMAL PIPELINE VIEW in sub-rail */}
        {!templateMode ? (
          <Box sx={{ p: 1.5 }}>
            {/* Section Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
              <Typography
                variant="caption"
                fontWeight={700}
                color="text.secondary"
                textTransform="uppercase"
                sx={{ fontSize: '0.68rem', letterSpacing: '0.04em' }}
              >
                Team Pipelines
              </Typography>
              <Tooltip title="Use a pipeline template">
                <IconButton size="small" onClick={() => setTemplateMode(true)} sx={{ p: 0.3 }}>
                  <AddIcon sx={{ fontSize: 16, color: brandColors.electricViolet }} />
                </IconButton>
              </Tooltip>
            </Box>

            {/* List of active pipelines */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6, mb: 2 }}>
              {pipelines.map((p) => {
                const pId = p._id || p.id;
                const isActive = (activePipeline?._id || activePipeline?.id) === pId || (!activePipeline && p.isDefault);
                return (
                  <Box
                    key={pId}
                    onClick={() => setActivePipeline(p)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      px: 1.1,
                      py: 0.65,
                      borderRadius: 1.5,
                      bgcolor: isActive ? brandColors.tintMist : 'transparent',
                      color: isActive ? brandColors.electricViolet : brandColors.midnight,
                      border: isActive ? `1px solid ${brandColors.pastelLilac}` : '1px solid transparent',
                      cursor: 'pointer',
                      '&:hover': {
                        bgcolor: isActive ? brandColors.tintMist : '#FAF8FD',
                      },
                      '&:hover .pipeline-delete-btn': {
                        opacity: 1,
                      },
                    }}
                  >
                    <Typography variant="body2" fontWeight={isActive ? 700 : 500} sx={{ fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.name}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.2, flexShrink: 0 }}>
                      {isActive && <CheckIcon sx={{ fontSize: 15 }} />}
                      <Tooltip title="Edit pipeline & stages">
                        <IconButton
                          size="small"
                          className="pipeline-delete-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditPipeline(p);
                          }}
                          sx={{
                            p: 0.25,
                            opacity: 0.35,
                            color: brandColors.electricViolet,
                            transition: 'opacity 0.15s ease',
                            '&:hover': { opacity: 1, bgcolor: '#F2E9FF' },
                          }}
                        >
                          <EditIcon sx={{ fontSize: 14 }} />
                        </IconButton>
                      </Tooltip>
                      {pipelines.length > 1 && (
                        <Tooltip title="Remove pipeline">
                          <IconButton
                            size="small"
                            className="pipeline-delete-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePipeline(pId, p.name);
                            }}
                            sx={{
                              p: 0.25,
                              opacity: 0.35,
                              color: '#DC2626',
                              transition: 'opacity 0.15s ease',
                              '&:hover': { opacity: 1, bgcolor: '#FEE2E2' },
                            }}
                          >
                            <DeleteIcon sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* Use a Template Link */}
            <Divider sx={{ my: 1.5, borderColor: '#ECE4F7' }} />
            <Box
              onClick={() => setTemplateMode(true)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1.1,
                borderRadius: 1.5,
                bgcolor: '#FAF8FD',
                cursor: 'pointer',
                border: '1px dashed #D1B8FF',
                overflow: 'hidden',
                '&:hover': { bgcolor: brandColors.tintMist },
              }}
            >
              <TemplateIcon sx={{ fontSize: 18, color: brandColors.electricViolet, flexShrink: 0 }} />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="subtitle2" noWrap fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.76rem', lineHeight: 1.25 }}>
                  Use a Template
                </Typography>
                <Typography variant="caption" noWrap color="text.secondary" sx={{ fontSize: '0.66rem', display: 'block', lineHeight: 1.2 }}>
                  Browse Teams & Industries
                </Typography>
              </Box>
            </Box>
          </Box>
        ) : (
          /* TEMPLATE BROWSER SUB-RAIL */
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            {/* Header with Search and Back */}
            <Box sx={{ p: 1.5, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="subtitle2" fontWeight={700} color="#FFFFFF" sx={{ fontSize: '0.82rem' }}>
                  Use a Template
                </Typography>
                <IconButton size="small" onClick={() => setTemplateMode(false)} sx={{ color: 'rgba(255,255,255,0.7)', p: 0.2 }}>
                  <BackIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Box>

              {/* Template Search Box */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  bgcolor: 'rgba(255,255,255,0.08)',
                  borderRadius: 1.5,
                  px: 1,
                  py: 0.2,
                }}
              >
                <SearchIcon sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 15, mr: 0.5 }} />
                <InputBase
                  placeholder="Search templates..."
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  sx={{ color: '#FFFFFF', fontSize: '0.72rem', width: '100%' }}
                />
              </Box>
            </Box>

            {/* Template Categories & Items List */}
            <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 1, '&::-webkit-scrollbar': { width: 4 } }}>
              {/* Group 1: For Teams */}
              <Box sx={{ mb: 1 }}>
                <Box
                  onClick={() => setTeamsExpanded(!teamsExpanded)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    py: 0.5,
                    px: 0.8,
                    cursor: 'pointer',
                    color: 'rgba(255,255,255,0.7)',
                    '&:hover': { color: '#FFFFFF' },
                  }}
                >
                  <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>
                    {teamsExpanded ? '∨ For Teams' : '› For Teams'}
                  </Typography>
                </Box>

                <Collapse in={teamsExpanded}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.3, mt: 0.3 }}>
                    {teamTemplates.map((t) => {
                      const isSelected = selectedTemplate.id === t.id;
                      return (
                        <Box
                          key={t.id}
                          onClick={() => {
                            setSelectedTemplate(t);
                            setPreviewOverlayOpen(true);
                          }}
                          sx={{
                            px: 1.2,
                            py: 0.5,
                            borderRadius: 1,
                            cursor: 'pointer',
                            fontSize: '0.74rem',
                            fontWeight: isSelected ? 700 : 500,
                            bgcolor: isSelected ? 'rgba(106, 47, 200, 0.4)' : 'transparent',
                            color: isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.8)',
                            borderLeft: isSelected ? `3px solid ${brandColors.lavender}` : '3px solid transparent',
                            '&:hover': {
                              bgcolor: isSelected ? 'rgba(106, 47, 200, 0.5)' : 'rgba(255,255,255,0.06)',
                              color: '#FFFFFF',
                            },
                          }}
                        >
                          {t.name}
                        </Box>
                      );
                    })}
                  </Box>
                </Collapse>
              </Box>

              {/* Group 2: For Industries */}
              <Box sx={{ mb: 1 }}>
                <Box
                  onClick={() => setIndustriesExpanded(!industriesExpanded)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    py: 0.5,
                    px: 0.8,
                    cursor: 'pointer',
                    color: 'rgba(255,255,255,0.7)',
                    '&:hover': { color: '#FFFFFF' },
                  }}
                >
                  <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>
                    {industriesExpanded ? '∨ For Industries' : '› For Industries'}
                  </Typography>
                </Box>

                <Collapse in={industriesExpanded}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.3, mt: 0.3 }}>
                    {industryTemplates.map((t) => {
                      const isSelected = selectedTemplate.id === t.id;
                      return (
                        <Box
                          key={t.id}
                          onClick={() => {
                            setSelectedTemplate(t);
                            setPreviewOverlayOpen(true);
                          }}
                          sx={{
                            px: 1.2,
                            py: 0.5,
                            borderRadius: 1,
                            cursor: 'pointer',
                            fontSize: '0.74rem',
                            fontWeight: isSelected ? 700 : 500,
                            bgcolor: isSelected ? 'rgba(106, 47, 200, 0.4)' : 'transparent',
                            color: isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.8)',
                            borderLeft: isSelected ? `3px solid ${brandColors.lavender}` : '3px solid transparent',
                            '&:hover': {
                              bgcolor: isSelected ? 'rgba(106, 47, 200, 0.5)' : 'rgba(255,255,255,0.06)',
                              color: '#FFFFFF',
                            },
                          }}
                        >
                          {t.name}
                        </Box>
                      );
                    })}
                  </Box>
                </Collapse>
              </Box>
            </Box>
          </Box>
        )}

        {/* Rail Collapse Toggle Button at bottom */}
        <Box sx={{ p: 1, borderTop: templateMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #ECE4F7' }}>
          <Button
            size="small"
            fullWidth
            onClick={() => setPipelineRailOpen(false)}
            startIcon={<CollapseIcon sx={{ fontSize: 16 }} />}
            sx={{
              fontSize: '0.7rem',
              color: templateMode ? 'rgba(255,255,255,0.7)' : 'text.secondary',
              textTransform: 'none',
              justifyContent: 'flex-start',
            }}
          >
            Collapse
          </Button>
        </Box>
      </Box>

      {/* ============================================================== */}
      {/* MAIN VIEW: EITHER ACTIVE KANBAN BOARD OR TEMPLATE PREVIEW HERO */}
      {/* ============================================================== */}
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', px: 1.5 }}>
        {/* Success Alert if cloned */}
        {cloningSuccessMsg && (
          <Alert severity="success" sx={{ mb: 1, py: 0.2, fontSize: '0.78rem' }}>
            {cloningSuccessMsg}
          </Alert>
        )}

        {/* Top Control Bar in Active Kanban mode */}
        {!templateMode && (
          <Box
            sx={{
              py: 0.8,
              px: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #ECE4F7',
              bgcolor: '#FFFFFF',
              borderRadius: 2,
              mb: 1.2,
            }}
          >
            {/* Left: Expand pipeline rail button + All Deals filter pill */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {!pipelineRailOpen && (
                <Tooltip title="Expand Pipelines">
                  <IconButton size="small" onClick={() => setPipelineRailOpen(true)} sx={{ p: 0.5, border: '1px solid #ECE4F7' }}>
                    <ExpandIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}

              {/* Filter Dropdown Pill (Bigin-style) */}
              <Button
                size="small"
                variant="outlined"
                onClick={(e) => setFilterAnchorEl(e.currentTarget)}
                endIcon={<ArrowDownIcon sx={{ fontSize: 16 }} />}
                sx={{
                  bgcolor: '#FAF8FD',
                  borderColor: brandColors.pastelLilac,
                  color: brandColors.midnight,
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  py: 0.3,
                  px: 1.5,
                  borderRadius: 2,
                }}
              >
                <FilterIcon sx={{ fontSize: 14, mr: 0.8, color: brandColors.electricViolet }} />
                {filterMode === 'all' && 'All Deals'}
                {filterMode === 'open' && 'Open Opportunities'}
                {filterMode === 'won' && 'Closed Won'}
                {filterMode === 'lost' && 'Closed Lost'}
              </Button>
              <Menu
                anchorEl={filterAnchorEl}
                open={Boolean(filterAnchorEl)}
                onClose={() => setFilterAnchorEl(null)}
                PaperProps={{ sx: { borderRadius: 2, border: '1px solid #ECE4F7', mt: 0.5 } }}
              >
                <MenuItem onClick={() => { setFilterMode('all'); setFilterAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>All Deals</MenuItem>
                <MenuItem onClick={() => { setFilterMode('open'); setFilterAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Open Opportunities</MenuItem>
                <MenuItem onClick={() => { setFilterMode('won'); setFilterAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Closed Won</MenuItem>
                <MenuItem onClick={() => { setFilterMode('lost'); setFilterAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Closed Lost</MenuItem>
              </Menu>

              {/* Active Pipeline Badge & Metrics */}
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.75rem', ml: 1 }}>
                Pipeline: <strong>{activePipeline?.name || 'Sales Pipeline'}</strong> • Total: <strong>{formatCurrency(filteredTotal)}</strong> ({filteredDeals.length} {filteredDeals.length === 1 ? 'deal' : 'deals'})
              </Typography>
            </Box>

            {/* Right Controls */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Button
                size="small"
                onClick={(e) => setSortAnchorEl(e.currentTarget)}
                endIcon={<ArrowDownIcon sx={{ fontSize: 15 }} />}
                sx={{ color: 'text.secondary', fontSize: '0.72rem', textTransform: 'none', py: 0.3 }}
              >
                Sort By: <strong style={{ marginLeft: 4, color: brandColors.midnight }}>
                  {sortBy === 'created' ? 'Created Time' : sortBy === 'amount' ? 'Deal Value' : 'Close Date'}
                </strong>
              </Button>
              <Menu
                anchorEl={sortAnchorEl}
                open={Boolean(sortAnchorEl)}
                onClose={() => setSortAnchorEl(null)}
                PaperProps={{ sx: { borderRadius: 2, border: '1px solid #ECE4F7' } }}
              >
                <MenuItem onClick={() => { setSortBy('created'); setSortAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Created Time</MenuItem>
                <MenuItem onClick={() => { setSortBy('amount'); setSortAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Deal Value</MenuItem>
                <MenuItem onClick={() => { setSortBy('closeDate'); setSortAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Expected Close Date</MenuItem>
              </Menu>

              <Divider orientation="vertical" flexItem sx={{ height: 18, my: 'auto', mx: 0.5 }} />

              <ToggleButtonGroup
                value={viewMode}
                exclusive
                onChange={(_, v) => v && setViewMode(v)}
                size="small"
                sx={{ height: 28 }}
              >
                <ToggleButton value="kanban" sx={{ px: 1, py: 0 }}>
                  <Tooltip title="Kanban Board"><KanbanIcon sx={{ fontSize: 16 }} /></Tooltip>
                </ToggleButton>
                <ToggleButton value="table" sx={{ px: 1, py: 0 }}>
                  <Tooltip title="Table View"><TableIcon sx={{ fontSize: 16 }} /></Tooltip>
                </ToggleButton>
              </ToggleButtonGroup>

              <Button
                size="small"
                variant="outlined"
                startIcon={<UploadIcon sx={{ fontSize: 15 }} />}
                onClick={() => setImportOpen(true)}
                sx={{
                  borderColor: brandColors.pastelLilac,
                  color: brandColors.electricViolet,
                  fontSize: '0.74rem',
                  textTransform: 'none',
                  py: 0.3,
                  px: 1.2,
                }}
              >
                Import
              </Button>

              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                onClick={() => handleOpenAddForStage(currentStages[0]?.id || 'new')}
                sx={{
                  bgcolor: brandColors.electricViolet,
                  '&:hover': { bgcolor: brandColors.royalIndigo },
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.76rem',
                  textTransform: 'none',
                  py: 0.4,
                  px: 1.6,
                  borderRadius: 1.5,
                }}
              >
                + Deal
              </Button>
            </Box>
          </Box>
        )}

        {/* ------------------------------------------------------------- */}
        {/* CASE A: TEMPLATE PREVIEW HERO (EXACT REPLICA OF USER IMAGES)  */}
        {/* ------------------------------------------------------------- */}
        {templateMode ? (
          <Box sx={{ position: 'relative', flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {/* Top Bar inside template view */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, px: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Button
                  size="small"
                  startIcon={<BackIcon sx={{ fontSize: 14 }} />}
                  onClick={() => setTemplateMode(false)}
                  sx={{ textTransform: 'none', color: brandColors.electricViolet, fontWeight: 700, fontSize: '0.76rem' }}
                >
                  Back to Board
                </Button>
                <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight}>
                  Previewing Template: <span style={{ color: brandColors.electricViolet }}>{selectedTemplate.name}</span>
                </Typography>
              </Box>

              {(() => {
                const existingMatch = pipelines.find(
                  (p) => p.name.toLowerCase() === selectedTemplate.name.toLowerCase()
                );
                return (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<ViewIcon sx={{ fontSize: 15 }} />}
                      onClick={() => {
                        if (existingMatch) {
                          setActivePipeline(existingMatch);
                          setTemplateMode(false);
                        } else {
                          setPreviewOverlayOpen((prev) => !prev);
                        }
                      }}
                      sx={{
                        borderColor: brandColors.pastelLilac,
                        color: brandColors.electricViolet,
                        fontWeight: 600,
                        fontSize: '0.76rem',
                        textTransform: 'none',
                        borderRadius: 1.5,
                      }}
                    >
                      {existingMatch ? 'View' : previewOverlayOpen ? 'View Stages' : 'Show Card'}
                    </Button>

                    <Button
                      variant="contained"
                      size="small"
                      disabled={cloningLoading || Boolean(existingMatch)}
                      onClick={() => handleUseTemplate(selectedTemplate)}
                      sx={{
                        bgcolor: existingMatch ? '#E5E7EB' : '#10B981',
                        '&:hover': { bgcolor: existingMatch ? '#E5E7EB' : '#059669' },
                        color: existingMatch ? '#6B7280' : '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        textTransform: 'none',
                        px: 2,
                        py: 0.4,
                        borderRadius: 1.5,
                      }}
                    >
                      {cloningLoading ? <CircularProgress size={16} color="inherit" /> : existingMatch ? 'Already Added' : 'Use this template'}
                    </Button>

                    {existingMatch && pipelines.length > 1 && (
                      <Button
                        variant="outlined"
                        color="error"
                        size="small"
                        startIcon={<DeleteIcon sx={{ fontSize: 15 }} />}
                        onClick={() => handleDeletePipeline(existingMatch._id || existingMatch.id, existingMatch.name)}
                        sx={{
                          fontWeight: 600,
                          fontSize: '0.76rem',
                          textTransform: 'none',
                          borderRadius: 1.5,
                        }}
                      >
                        Delete
                      </Button>
                    )}
                  </Box>
                );
              })()}
            </Box>

            {/* Background Stages Grid (Clean Preview Skeleton) */}
            <Box
              sx={{
                display: 'flex',
                gap: 1.2,
                overflowX: 'auto',
                flexGrow: 1,
                opacity: previewOverlayOpen ? 0.65 : 1,
                pointerEvents: previewOverlayOpen ? 'none' : 'auto',
                filter: previewOverlayOpen ? 'blur(0.2px)' : 'none',
                pb: 2,
              }}
            >
              {selectedTemplate.stages.map((st, idx) => (
                <Box
                  key={st.id}
                  sx={{
                    flex: '0 0 250px',
                    width: 250,
                    bgcolor: '#FFFFFF',
                    borderRadius: 2,
                    border: '1px solid #ECE4F7',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Box sx={{ height: 3.5, bgcolor: st.color, borderTopLeftRadius: 8, borderTopRightRadius: 8 }} />
                  <Box sx={{ p: 1.2, borderBottom: '1px solid #F1EDF8' }}>
                    <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.82rem' }}>
                      {st.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                      Stage {idx + 1} • {st.probability}% probability
                    </Typography>
                  </Box>

                  {/* Sample skeleton card */}
                  <Box sx={{ p: 1 }}>
                    <Card sx={{ p: 1.2, bgcolor: '#FAF8FD', border: '1px solid #E8DFF5', borderRadius: 1.5, mb: 1 }}>
                      <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.78rem', color: brandColors.midnight }}>
                        Sample Request #{idx + 1}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', display: 'block' }}>
                        Ted Watson • ₹ 1,250
                      </Typography>
                    </Card>
                    <Card sx={{ p: 1.2, bgcolor: '#FFFFFF', border: '1px dashed #E8DFF5', borderRadius: 1.5 }}>
                      <Box sx={{ height: 12, bgcolor: '#F3F4F6', borderRadius: 1, width: '70%', mb: 0.6 }} />
                      <Box sx={{ height: 8, bgcolor: '#F3F4F6', borderRadius: 1, width: '45%' }} />
                    </Card>
                  </Box>
                </Box>
              ))}
            </Box>

            {/* CENTRAL OVERLAY HERO BANNER */}
            {previewOverlayOpen && (
              <Box
                sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  bgcolor: '#FFFFFF',
                  borderRadius: 3,
                  boxShadow: '0 8px 32px rgba(11, 7, 32, 0.14)',
                  border: '1px solid #ECE4F7',
                  p: 4,
                  textAlign: 'center',
                  maxWidth: 480,
                  width: '90%',
                  zIndex: 10,
                }}
              >
                {/* Funnel Icon Illustration */}
                <Box
                  sx={{
                    width: 58,
                    height: 58,
                    borderRadius: '50%',
                    bgcolor: brandColors.tintMist,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2,
                  }}
                >
                  <FunnelIcon sx={{ fontSize: 32, color: brandColors.electricViolet }} />
                </Box>

                <Typography variant="h5" fontWeight={800} color={brandColors.midnight} sx={{ fontSize: '1.4rem', mb: 1 }}>
                  {selectedTemplate.name}
                </Typography>

                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.84rem', lineHeight: 1.5, mb: 3 }}>
                  {selectedTemplate.description}
                </Typography>

                {(() => {
                  const existingMatch = pipelines.find(
                    (p) => p.name.toLowerCase() === selectedTemplate.name.toLowerCase()
                  );
                  return (
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.2, flexWrap: 'wrap' }}>
                      <Button
                        variant="outlined"
                        startIcon={<ViewIcon sx={{ fontSize: 17 }} />}
                        onClick={() => {
                          if (existingMatch) {
                            setActivePipeline(existingMatch);
                            setTemplateMode(false);
                          } else {
                            setPreviewOverlayOpen(false);
                          }
                        }}
                        sx={{
                          borderColor: brandColors.pastelLilac,
                          color: brandColors.electricViolet,
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          textTransform: 'none',
                          px: 2.2,
                          py: 0.9,
                          borderRadius: 2,
                        }}
                      >
                        View
                      </Button>

                      <Button
                        variant="outlined"
                        startIcon={<EditIcon sx={{ fontSize: 17 }} />}
                        onClick={() =>
                          existingMatch
                            ? handleOpenEditPipeline(existingMatch)
                            : handleOpenCustomizeTemplate(selectedTemplate)
                        }
                        sx={{
                          borderColor: '#CBD5E1',
                          color: brandColors.midnight,
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          textTransform: 'none',
                          px: 2.2,
                          py: 0.9,
                          borderRadius: 2,
                        }}
                      >
                        {existingMatch ? 'Edit Pipeline' : 'Use & Edit'}
                      </Button>

                      <Button
                        variant="contained"
                        disabled={cloningLoading || Boolean(existingMatch)}
                        onClick={() => handleUseTemplate(selectedTemplate)}
                        sx={{
                          bgcolor: existingMatch ? '#E5E7EB' : '#10B981',
                          '&:hover': { bgcolor: existingMatch ? '#E5E7EB' : '#059669' },
                          color: existingMatch ? '#6B7280' : '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.86rem',
                          textTransform: 'none',
                          px: 3,
                          py: 0.9,
                          borderRadius: 2,
                          boxShadow: existingMatch ? 'none' : '0 4px 14px rgba(16, 185, 129, 0.3)',
                        }}
                      >
                        {cloningLoading ? <CircularProgress size={20} color="inherit" /> : existingMatch ? 'Already Added' : 'Use this template'}
                      </Button>

                      {existingMatch && pipelines.length > 1 && (
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<DeleteIcon sx={{ fontSize: 17 }} />}
                          onClick={() => handleDeletePipeline(existingMatch._id || existingMatch.id, existingMatch.name)}
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.84rem',
                            textTransform: 'none',
                            px: 2.2,
                            py: 0.9,
                            borderRadius: 2,
                          }}
                        >
                          Delete
                        </Button>
                      )}
                    </Box>
                  );
                })()}

                <Box sx={{ mt: 2 }}>
                  <Button
                    size="small"
                    onClick={() => setTemplateMode(false)}
                    sx={{ color: 'text.secondary', textTransform: 'none', fontSize: '0.74rem' }}
                  >
                    Back to Current Board
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
        ) : (
          /* ------------------------------------------------------------- */
          /* CASE B: NORMAL ACTIVE PIPELINE KANBAN BOARD                   */
          /* ------------------------------------------------------------- */
          <>
            {viewMode === 'kanban' ? (
              <Box
                sx={{
                  display: 'flex',
                  gap: 1.2,
                  overflowX: 'auto',
                  flexGrow: 1,
                  pb: 1.5,
                  height: 'calc(100% - 90px)',
                  '&::-webkit-scrollbar': { height: 7 },
                  '&::-webkit-scrollbar-thumb': { bgcolor: brandColors.pastelLilac, borderRadius: 4 },
                }}
              >
                {visibleStages.map((st: any) => {
                  const stageDeals = filteredDeals.filter((d) => d.stageId === st.id);
                  const stageTotal = stageDeals.reduce((sum, d) => sum + (d.amount || 0), 0);

                  return (
                    <Box
                      key={st.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverStageId !== st.id) setDragOverStageId(st.id);
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node) && dragOverStageId === st.id) {
                          setDragOverStageId(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const droppedId = e.dataTransfer.getData('text/plain') || draggedDealId;
                        setDragOverStageId(null);
                        setDraggedDealId(null);
                        if (!droppedId) return;
                        const deal = deals.find((item) => item.id === droppedId);
                        if (deal && deal.stageId !== st.id) {
                          handleOpenMove(deal, st.id);
                        }
                      }}
                      sx={{
                        flex: '0 0 260px',
                        width: 260,
                        bgcolor: dragOverStageId === st.id ? '#FAF5FF' : '#FFFFFF',
                        borderRadius: 2,
                        border: dragOverStageId === st.id ? `2px dashed ${brandColors.electricViolet}` : '1px solid #ECE4F7',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 1px 3px rgba(11, 7, 32, 0.03)',
                        transition: 'background-color 0.15s ease, border-color 0.15s ease',
                      }}
                    >
                      {/* Top Stage Header (Bigin-Style) */}
                      <Box>
                        {/* Top colored accent indicator */}
                        <Box sx={{ height: 3.5, bgcolor: st.color, borderTopLeftRadius: 8, borderTopRightRadius: 8 }} />

                        <Box sx={{ p: 1.2, borderBottom: '1px solid #F1EDF8' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle2" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.82rem' }}>
                              {st.name}
                            </Typography>
                            <IconButton size="small" sx={{ p: 0.2 }}>
                              <MoreIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                            </IconButton>
                          </Box>

                          {/* Stage Summary Subtitle: ₹ 0.00 • 0 Deals */}
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem', fontWeight: 600, display: 'block', mt: 0.2 }}>
                            {formatCurrency(stageTotal)} • {stageDeals.length} {stageDeals.length === 1 ? 'Deal' : 'Deals'}
                          </Typography>

                          <Typography variant="caption" sx={{ color: '#9CA3AF', fontSize: '0.64rem', display: 'block', mt: 0.2 }}>
                            Add a Description for this stage
                          </Typography>
                        </Box>

                        {/* Stage Deal Cards or Clean Empty State */}
                        <Box
                          sx={{
                            p: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1,
                            maxHeight: 'calc(100vh - 235px)',
                            overflowY: 'auto',
                            minHeight: 180,
                            '&::-webkit-scrollbar': { width: 5 },
                            '&::-webkit-scrollbar-thumb': { bgcolor: '#E5E7EB', borderRadius: 3 },
                          }}
                        >
                          {stageDeals.length === 0 ? (
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                height: 140,
                                textAlign: 'center',
                              }}
                            >
                              <Typography variant="caption" sx={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: '0.76rem' }}>
                                This stage is empty
                              </Typography>
                            </Box>
                          ) : (
                            stageDeals.map((d) => (
                              <Card
                                key={d.id}
                                draggable
                                onDragStart={(e) => {
                                  setDraggedDealId(d.id);
                                  e.dataTransfer.setData('text/plain', d.id);
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                                onDragEnd={() => {
                                  setDraggedDealId(null);
                                  setDragOverStageId(null);
                                }}
                                sx={{
                                  p: 1.2,
                                  bgcolor: '#FFFFFF',
                                  borderRadius: 1.5,
                                  border: '1px solid #ECE4F7',
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                                  cursor: 'grab',
                                  opacity: draggedDealId === d.id ? 0.55 : 1,
                                  transition: 'all 0.15s ease',
                                  '&:active': {
                                    cursor: 'grabbing',
                                  },
                                  '&:hover': {
                                    boxShadow: '0 3px 10px rgba(11, 7, 32, 0.08)',
                                    borderColor: brandColors.pastelLilac,
                                  },
                                }}
                              >
                                <Typography variant="body2" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.82rem', lineHeight: 1.2, mb: 0.5 }}>
                                  {d.name}
                                </Typography>

                                {(d.companyName || d.contactName) && (
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.8 }}>
                                    <PersonIcon sx={{ fontSize: 13, color: brandColors.lavender }} />
                                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                                      {d.contactName || d.companyName}
                                    </Typography>
                                  </Box>
                                )}

                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.6 }}>
                                  <Typography variant="body2" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.82rem' }}>
                                    {formatCurrency(d.amount)}
                                  </Typography>

                                  {d.expectedClose && (
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                                      <CalendarIcon sx={{ fontSize: 12, color: '#D97706' }} />
                                      <Typography variant="caption" sx={{ fontSize: '0.66rem', color: '#D97706', fontWeight: 600 }}>
                                        {d.expectedClose.split('T')[0]}
                                      </Typography>
                                    </Box>
                                  )}
                                </Box>

                                <Box sx={{ mt: 0.8, pt: 0.6, borderTop: '1px dashed #F1EDF8', display: 'flex', justifyContent: 'flex-end' }}>
                                  <Button
                                    size="small"
                                    endIcon={<MoveIcon sx={{ fontSize: 13 }} />}
                                    onClick={() => {
                                      const nextIdx = currentStages.findIndex((s: any) => s.id === d.stageId) + 1;
                                      if (nextIdx < currentStages.length) {
                                        handleOpenMove(d, currentStages[nextIdx].id);
                                      }
                                    }}
                                    sx={{
                                      fontSize: '0.66rem',
                                      color: brandColors.electricViolet,
                                      py: 0.1,
                                      px: 0.8,
                                      textTransform: 'none',
                                    }}
                                  >
                                    Advance
                                  </Button>
                                </Box>
                              </Card>
                            ))
                          )}
                        </Box>
                      </Box>

                      {/* Stage Bottom Footer (+ Deal Button directly into this stage) */}
                      <Box
                        sx={{
                          p: 0.8,
                          borderTop: '1px solid #F1EDF8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          bgcolor: '#FAF8FD',
                          borderBottomLeftRadius: 8,
                          borderBottomRightRadius: 8,
                        }}
                      >
                        <Button
                          size="small"
                          startIcon={<AddIcon sx={{ fontSize: 14 }} />}
                          onClick={() => handleOpenAddForStage(st.id)}
                          sx={{
                            fontSize: '0.72rem',
                            color: 'text.secondary',
                            textTransform: 'none',
                            fontWeight: 600,
                            '&:hover': { color: brandColors.electricViolet },
                          }}
                        >
                          + Deal
                        </Button>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            ) : (
              /* Table View Alternative */
              <TableContainer component={Paper} sx={{ flexGrow: 1, border: '1px solid #ECE4F7', borderRadius: 2 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: brandColors.tintMist }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Deal Name</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Company / Account</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Stage</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Amount</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Close Date</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredDeals.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                          No deals found in this pipeline view.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredDeals.map((d) => (
                        <TableRow key={d.id} hover>
                          <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem', color: brandColors.midnight }}>
                            {d.name}
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.75rem' }}>{d.companyName || '—'}</TableCell>
                          <TableCell>
                            <Chip
                              label={d.stageId?.replace('_', ' ').toUpperCase()}
                              size="small"
                              sx={{ fontSize: '0.62rem', height: 18, fontWeight: 700 }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem', color: brandColors.electricViolet }}>
                            {formatCurrency(d.amount)}
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.72rem' }}>{d.expectedClose?.split('T')[0] || '—'}</TableCell>
                          <TableCell align="right">
                            <Button
                              size="small"
                              onClick={() => {
                                const nextIdx = currentStages.findIndex((s: any) => s.id === d.stageId) + 1;
                                if (nextIdx < currentStages.length) handleOpenMove(d, currentStages[nextIdx].id);
                              }}
                              sx={{ fontSize: '0.7rem', textTransform: 'none' }}
                            >
                              Advance
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* Bigin-Style Bottom Status Ribbon */}
            <Box
              sx={{
                height: 28,
                px: 1.5,
                bgcolor: '#FFFFFF',
                borderTop: '1px solid #ECE4F7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderRadius: 1,
                mt: 0.5,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Chip
                  label={activePipeline?.name || 'Sales Pipeline Standard'}
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: '0.65rem',
                    bgcolor: brandColors.tintMist,
                    color: brandColors.electricViolet,
                    fontWeight: 600,
                    borderRadius: 1,
                  }}
                />
                <IconButton size="small" sx={{ p: 0.2 }} onClick={() => setTemplateMode(true)}>
                  <Tooltip title="Clone new pipeline from template">
                    <AddIcon sx={{ fontSize: 14, color: brandColors.electricViolet }} />
                  </Tooltip>
                </IconButton>
              </Box>
              <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
                {filteredDeals.length} deals in view • All systems operational
              </Typography>
            </Box>
          </>
        )}
      </Box>

      {/* Add Deal Modal */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleAddDeal}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight, fontSize: '1rem' }}>
            Create New Deal
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
            {addError && <Alert severity="error">{addError}</Alert>}

            <TextField
              label="Deal Name"
              required
              fullWidth
              size="small"
              value={dealName}
              onChange={(e) => setDealName(e.target.value)}
              placeholder="e.g. Enterprise Cloud License"
            />

            <TextField
              label="Deal Value"
              type="number"
              required
              fullWidth
              size="small"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 150000"
            />

            <TextField
              select
              label="Pipeline Stage"
              fullWidth
              size="small"
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
            >
              {currentStages.map((st: any) => (
                <MenuItem key={st.id} value={st.id}>
                  {st.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Associated Company"
              fullWidth
              size="small"
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
            >
              <MenuItem value="">
                <em>None</em>
              </MenuItem>
              {companies.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Expected Close Date"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={expectedClose}
              onChange={(e) => setExpectedClose(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setAddOpen(false)} color="inherit" sx={{ textTransform: 'none' }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={addLoading}
              sx={{ bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo }, textTransform: 'none' }}
            >
              {addLoading ? <CircularProgress size={20} color="inherit" /> : 'Create Deal'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Stage Move Gating Modal */}
      <Dialog open={moveOpen} onClose={() => setMoveOpen(false)} maxWidth="xs" fullWidth>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            if (selectedDeal) {
              executeMove(selectedDeal.id, targetStage, lostReason, gatingCloseDate);
            }
          }}
        >
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>
            Advance Deal Stage
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
            {moveError && <Alert severity="error">{moveError}</Alert>}

            {targetStage === 'lost' ? (
              <>
                <Typography variant="body2" color="text.secondary">
                  Please provide a mandatory reason for marking this deal as <strong>Lost</strong>.
                </Typography>
                <TextField
                  label="Lost Reason"
                  required
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  value={lostReason}
                  onChange={(e) => setLostReason(e.target.value)}
                  placeholder="e.g. Budget cuts, chosen competitor"
                />
              </>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary">
                  Please provide an Expected Close Date before advancing to <strong>Negotiation / Review</strong>.
                </Typography>
                <TextField
                  label="Expected Close Date"
                  type="date"
                  required
                  fullWidth
                  size="small"
                  InputLabelProps={{ shrink: true }}
                  value={gatingCloseDate}
                  onChange={(e) => setGatingCloseDate(e.target.value)}
                />
              </>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setMoveOpen(false)} color="inherit" sx={{ textTransform: 'none' }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              sx={{ bgcolor: targetStage === 'lost' ? '#DC2626' : brandColors.electricViolet, textTransform: 'none' }}
            >
              Update Stage
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Edit Pipeline & Stages Modal */}
      <Dialog
        open={editPipelineOpen}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick') handleCancelPipelineEdit();
        }}
        maxWidth="sm"
        fullWidth
      >
        <Box component="form" onSubmit={handleSavePipelineEdit}>
          <DialogTitle sx={{ fontWeight: 700, color: brandColors.midnight }}>
            {editingPipelineId ? 'Edit Pipeline & Stages' : 'Customize & Use Template'}
          </DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
            {editPipelineError && <Alert severity="error">{editPipelineError}</Alert>}

            <TextField
              label="Pipeline Name"
              required
              fullWidth
              size="small"
              value={editPipelineName}
              onChange={(e) => setEditPipelineName(e.target.value)}
            />

            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase' }}>
                  Pipeline Stages ({editStages.length})
                </Typography>
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() =>
                    setEditStages((prev) => [
                      ...prev,
                      {
                        id: `stage_${Date.now()}`,
                        name: `New Stage ${prev.length + 1}`,
                        probability: 100,
                      },
                    ])
                  }
                  sx={{ textTransform: 'none', fontWeight: 700, color: brandColors.electricViolet }}
                >
                  Add Stage
                </Button>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxHeight: 300, overflowY: 'auto', pr: 0.5 }}>
                {editStages.map((st, idx) => (
                  <Box
                    key={st.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 1,
                      borderRadius: 1.5,
                      border: '1px solid #ECE4F7',
                      bgcolor: '#FAF8FD',
                    }}
                  >
                    <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ width: 22, textAlign: 'center' }}>
                      {idx + 1}.
                    </Typography>
                    <TextField
                      size="small"
                      fullWidth
                      value={st.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditStages((prev) => prev.map((item, i) => (i === idx ? { ...item, name: val } : item)));
                      }}
                      placeholder="Stage name"
                      sx={{ bgcolor: '#FFFFFF' }}
                    />
                    <TextField
                      size="small"
                      type="text"
                      label="Win %"
                      value={st.probability}
                      onFocus={() => {
                        if (st.probability === 0) {
                          setEditStages((prev) => prev.map((item, i) => (i === idx ? { ...item, probability: '' } : item)));
                        }
                      }}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                        if (digits === '') {
                          setEditStages((prev) => prev.map((item, i) => (i === idx ? { ...item, probability: '' } : item)));
                          return;
                        }
                        const clamped = Math.min(100, Number(digits));
                        setEditStages((prev) => prev.map((item, i) => (i === idx ? { ...item, probability: clamped } : item)));
                      }}
                      onBlur={() => {
                        if (st.probability === '') {
                          setEditStages((prev) => prev.map((item, i) => (i === idx ? { ...item, probability: 0 } : item)));
                        }
                      }}
                      inputProps={{ inputMode: 'numeric', style: { textAlign: 'center', paddingLeft: 8, paddingRight: 8 } }}
                      sx={{
                        width: 84,
                        flexShrink: 0,
                        bgcolor: '#FFFFFF',
                      }}
                    />
                    <IconButton size="small" disabled={idx === 0} onClick={() => handleMoveEditStage(idx, -1)}>
                      <MoveUpIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" disabled={idx === editStages.length - 1} onClick={() => handleMoveEditStage(idx, 1)}>
                      <MoveDownIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      disabled={editStages.length <= 2}
                      onClick={() => setEditStages((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={handleCancelPipelineEdit} color="inherit" sx={{ textTransform: 'none' }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={editPipelineLoading}
              sx={{ bgcolor: brandColors.electricViolet, textTransform: 'none', fontWeight: 700 }}
            >
              {editPipelineLoading ? <CircularProgress size={20} color="inherit" /> : editingPipelineId ? 'Save Changes' : 'Create Pipeline'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Bulk Import Modal */}
      <BulkImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        defaultEntity="deals"
        onImportSuccess={() => fetchDeals()}
      />
    </Box>
  );
};
