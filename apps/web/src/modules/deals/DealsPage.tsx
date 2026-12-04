import React, { useState, useEffect, useRef } from 'react';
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
  Popover,
  Switch,
  FormControlLabel,
  LinearProgress,
  Avatar,
  Drawer,
} from '@mui/material';
import {
  Add as AddIcon,
  ViewKanban as BoardIcon,
  TableRows as TableIcon,
  GridView as GridIcon,
  Tune as GridSettingsIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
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
import { useSearchParams } from 'react-router-dom';
import api from '../../core/api/client';
import { brandColors } from '../../core/theme/theme';
import { useAuth } from '../../core/auth/AuthContext';
import { formatCurrency as formatCurrencyValue } from '../../core/utils/currency';
import { BulkImportDialog } from '../../shared/components/BulkImportDialog';
import { PIPELINE_TEMPLATES, PipelineTemplate } from './pipelineTemplates';
import { DealDetailDrawer } from './DealDetailDrawer';
import { DealCelebrationOverlay } from './DealCelebrationOverlay';

export const DealsPage: React.FC = () => {
  const { workspace } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [deals, setDeals] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'board' | 'grid' | 'table'>('board');
  const [importOpen, setImportOpen] = useState(false);
  const [dealSearch, setDealSearch] = useState('');
  const [inspectedDeal, setInspectedDeal] = useState<any | null>(null);

  // Interactive Grid & Board Settings Panel
  const [gridSettingsAnchor, setGridSettingsAnchor] = useState<null | HTMLElement>(null);
  const [columnDensity, setColumnDensity] = useState<'compact' | 'comfortable' | 'wide'>('comfortable');
  const [cardDensity, setCardDensity] = useState<'detailed' | 'compact'>('detailed');
  const [showClosedStages, setShowClosedStages] = useState(false);
  const [showStageProgress, setShowStageProgress] = useState(true);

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

  // Last-stage completion / discard dialog + minimal cheer animation + Closed Deals drawer
  const [closeChoiceDeal, setCloseChoiceDeal] = useState<any | null>(null);
  const [cheerBanner, setCheerBanner] = useState<{ dealName: string; amount: number } | null>(null);
  const [closedDealsOpen, setClosedDealsOpen] = useState(false);
  const [closedDealsSort, setClosedDealsSort] = useState<'newest' | 'highest' | 'lowest'>('newest');
  const [closedDealFilterId, setClosedDealFilterId] = useState<string>('');
  const migratedFinalStageRef = useRef(false);
  const boardScrollRef = useRef<HTMLDivElement>(null);
  const panStateRef = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });

  // Drag & drop state
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  useEffect(() => {
    fetchPipelines();
    fetchDeals();
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (searchParams.get('quickAdd') === '1') {
      setAddOpen(true);
      searchParams.delete('quickAdd');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const onImported = () => {
      fetchDeals();
      fetchCompanies();
    };
    window.addEventListener('crm:data-imported', onImported);
    return () => window.removeEventListener('crm:data-imported', onImported);
  }, []);

  // Auto-move existing deals sitting in the final completion stage of custom pipelines (without a 'won' stage) into Closed Deals
  useEffect(() => {
    if (migratedFinalStageRef.current || pipelines.length === 0 || deals.length === 0) return;
    const finalCompletionStageIds = new Set<string>();
    pipelines.forEach((p: any) => {
      const stages = Array.isArray(p.stages) ? p.stages : [];
      if (stages.length === 0) return;
      const hasExplicitWon = stages.some((s: any) => s.type === 'won' || s.id === 'won');
      if (!hasExplicitWon) {
        const lastStage = stages[stages.length - 1];
        if (lastStage && lastStage.type !== 'lost' && lastStage.id !== 'lost') {
          finalCompletionStageIds.add(lastStage.id);
        }
      }
    });

    const toComplete = deals.filter((d) => finalCompletionStageIds.has(d.stageId));
    if (toComplete.length > 0) {
      migratedFinalStageRef.current = true;
      setDeals((prev) =>
        prev.map((d) => (finalCompletionStageIds.has(d.stageId) ? { ...d, stageId: 'won' } : d))
      );
      Promise.all(
        toComplete.map((d) => api.patch(`/deals/${d.id}/stage`, { stageId: 'won' }))
      )
        .then(() => fetchDeals())
        .catch((err) => console.error('Failed to migrate final-stage deals:', err));
    } else {
      migratedFinalStageRef.current = true;
    }
  }, [pipelines, deals]);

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
      const isWonTarget =
        stage === 'won' ||
        wonStageIds.has(stage) ||
        allWonStageIds.has(stage);
      if (isWonTarget) {
        const closedDeal = previousDeals.find((d) => d.id === id);
        if (closedDeal) {
          setCheerBanner({ dealName: closedDeal.name, amount: Number(closedDeal.amount || 0) });
          setTimeout(() => setCheerBanner(null), 2500);
        }
      }
      fetchDeals();
    } catch (err: any) {
      setDeals(previousDeals);
      setMoveError(err.response?.data?.error || 'Failed to update stage');
    }
  };

  const formatCurrency = (val: number) => formatCurrencyValue(val, workspace?.currency);

  const handleAdvanceDeal = (deal: any) => {
    const visIdx = visibleStages.findIndex((s: any) => s.id === deal.stageId);
    // If deal is already in the last visible stage OR advancing from the stage right before the final stage -> complete immediately
    if (visIdx === -1 || visIdx >= visibleStages.length - 2) {
      executeMove(deal.id, 'won');
      return;
    }
    handleOpenMove(deal, visibleStages[visIdx + 1].id);
  };

  // Current active stages (from active pipeline or fallback)
  const currentStages = activePipeline?.stages?.map((s: any) => ({
    id: s.id,
    name: s.name,
    color: s.color || brandColors.electricViolet,
    probability: s.probability,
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
  const allWonStageIds = new Set<string>(['won']);
  pipelines.forEach((p: any) => {
    (p.stages || []).forEach((s: any) => {
      if (s.type === 'won' || s.id === 'won') allWonStageIds.add(s.id);
    });
  });
  const closedWonDeals = deals.filter((d) => allWonStageIds.has(d.stageId));
  const closedWonTotal = closedWonDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);

  const lostStageIds = new Set<string>(
    currentStages.filter((s: any) => s.type === 'lost' || s.id === 'lost').map((s: any) => s.id)
  );

  // Visible Kanban columns: never show Won/Completed stage on the board; they live in "Closed Deals" header section
  const visibleStages = currentStages.filter((s: any) => {
    if (wonStageIds.has(s.id)) return false;
    if (filterMode === 'open') return !lostStageIds.has(s.id);
    if (filterMode === 'lost') return lostStageIds.has(s.id);
    if (!showClosedStages && lostStageIds.has(s.id)) return false;
    return true;
  });

  const activeStageIds = new Set<string>(currentStages.map((s: any) => s.id));

  // Filtered Deals (scoped to active open/lost pipeline stages + filterMode + dealSearch)
  const filteredDeals = deals.filter((d) => {
    if (allWonStageIds.has(d.stageId)) return false;
    if (!activeStageIds.has(d.stageId)) return false;
    if (filterMode === 'open') return !lostStageIds.has(d.stageId);
    if (filterMode === 'lost') return lostStageIds.has(d.stageId);
    if (dealSearch.trim()) {
      const q = dealSearch.toLowerCase();
      const match =
        d.name?.toLowerCase().includes(q) ||
        d.companyName?.toLowerCase().includes(q) ||
        d.contactName?.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === 'amount') return (b.amount || 0) - (a.amount || 0);
    if (sortBy === 'closeDate') return new Date(a.expectedClose || 0).getTime() - new Date(b.expectedClose || 0).getTime();
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  const filteredTotal = filteredDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const stageProbMap = new Map<string, number>(
    currentStages.map((s: any, idx: number) => [
      s.id,
      s.probability !== undefined && s.probability !== null
        ? Number(s.probability)
        : s.type === 'won'
        ? 100
        : s.type === 'lost'
        ? 0
        : Math.round(((idx + 1) / Math.max(1, currentStages.length)) * 100),
    ])
  );
  const weightedForecast = filteredDeals.reduce(
    (sum, d) => sum + Number(d.amount || 0) * ((stageProbMap.get(d.stageId) || 0) / 100),
    0
  );
  const wonCount = deals.filter((d) => activeStageIds.has(d.stageId) && wonStageIds.has(d.stageId)).length;
  const totalInPipe = deals.filter((d) => activeStageIds.has(d.stageId)).length;
  const pipeWinRate = totalInPipe > 0 ? Math.round((wonCount / totalInPipe) * 100) : 0;
  const columnWidth = columnDensity === 'compact' ? 245 : columnDensity === 'wide' ? 340 : 290;

  // Filtered Templates by search query
  const teamTemplates = PIPELINE_TEMPLATES.filter(
    (t) => t.category === 'teams' && t.name.toLowerCase().includes(templateSearch.toLowerCase())
  );
  const industryTemplates = PIPELINE_TEMPLATES.filter(
    (t) => t.category === 'industries' && t.name.toLowerCase().includes(templateSearch.toLowerCase())
  );

  return (
    <Box sx={{ display: 'flex', width: '100%', height: { xs: 'auto', md: 'calc(100vh - 66px)' }, overflow: { xs: 'visible', md: 'hidden' } }}>
      {/* ============================================================== */}
      {/* BIGIN-STYLE SUB-SIDEBAR (Pipelines & Use a Template)           */}
      {/* ============================================================== */}
      <Box
        sx={{
          width: templateMode && pipelineRailOpen ? 240 : 0,
          transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          bgcolor: '#0F172A',
          color: '#FFFFFF',
          borderRight: templateMode && pipelineRailOpen ? '1px solid #1E293B' : 'none',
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

        {/* Top Pipeline Command Header (Full-Width Modern Layout) */}
        {!templateMode && (
          <Card
            sx={{
              mb: 1.5,
              borderRadius: 3,
              border: `1px solid ${brandColors.pastelLilac}`,
              bgcolor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 4px 20px rgba(2, 132, 199, 0.06)',
              overflow: 'visible',
            }}
          >
            {/* Row 1: Horizontal Pipeline Switcher Pills + Live Analytics Strip */}
            <Box
              sx={{
                px: 2,
                py: 1.1,
                borderBottom: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.2,
              }}
            >
              {/* Pipeline Switcher Pills */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
                {pipelines.map((p) => {
                  const pId = p._id || p.id;
                  const isActive = (activePipeline?._id || activePipeline?.id) === pId || (!activePipeline && p.isDefault);
                  const pStageIds = new Set((p.stages || []).map((s: any) => s.id));
                  const pCount = deals.filter((d) => pStageIds.has(d.stageId)).length;
                  return (
                    <Box
                      key={pId}
                      onClick={() => setActivePipeline(p)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.8,
                        px: 1.4,
                        py: 0.55,
                        borderRadius: 2,
                        cursor: 'pointer',
                        background: isActive
                          ? 'linear-gradient(135deg, #0284C7 0%, #38BDF8 70%, #F472B6 100%)'
                          : '#F8FAFC',
                        color: isActive ? '#FFFFFF' : brandColors.midnight,
                        border: isActive ? 'none' : '1px solid #E2E8F0',
                        boxShadow: isActive ? '0 4px 12px rgba(2, 132, 199, 0.24)' : 'none',
                        transition: 'all 0.15s ease',
                        '&:hover': {
                          borderColor: brandColors.electricViolet,
                          transform: 'translateY(-1px)',
                        },
                        '&:hover .pipe-actions': { opacity: 1 },
                      }}
                    >
                      <Typography variant="body2" fontWeight={700} sx={{ fontSize: '0.78rem' }}>
                        {p.name}
                      </Typography>
                      <Chip
                        label={pCount}
                        size="small"
                        sx={{
                          height: 18,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          bgcolor: isActive ? 'rgba(255,255,255,0.22)' : brandColors.tintMist,
                          color: isActive ? '#FFFFFF' : brandColors.royalIndigo,
                        }}
                      />
                      <Box className="pipe-actions" sx={{ display: 'flex', alignItems: 'center', gap: 0.2, opacity: isActive ? 0.9 : 0.4 }}>
                        <Tooltip title="Edit pipeline & stages">
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditPipeline(p);
                            }}
                            sx={{ p: 0.2, color: isActive ? '#FFFFFF' : brandColors.electricViolet }}
                          >
                            <EditIcon sx={{ fontSize: 13 }} />
                          </IconButton>
                        </Tooltip>
                        {pipelines.length > 1 && (
                          <Tooltip title="Delete pipeline">
                            <IconButton
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeletePipeline(pId, p.name);
                              }}
                              sx={{ p: 0.2, color: isActive ? '#FFFFFF' : '#DC2626' }}
                            >
                              <DeleteIcon sx={{ fontSize: 13 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </Box>
                  );
                })}

                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<TemplateIcon sx={{ fontSize: 15 }} />}
                  onClick={() => setTemplateMode(true)}
                  sx={{
                    borderStyle: 'dashed',
                    borderColor: brandColors.pastelLilac,
                    color: brandColors.electricViolet,
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    py: 0.45,
                    px: 1.3,
                    borderRadius: 2,
                    '&:hover': { bgcolor: brandColors.tintMist, borderColor: brandColors.electricViolet },
                  }}
                >
                  Templates
                </Button>
              </Box>

              {/* Live Pipeline Analytics Pills */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Box sx={{ px: 1.3, py: 0.45, borderRadius: 2, bgcolor: '#F0F9FF', border: `1px solid ${brandColors.pastelLilac}` }}>
                  <Typography variant="caption" color="#64748B" fontWeight={600} sx={{ fontSize: '0.66rem', display: 'block', lineHeight: 1.1 }}>
                    PIPELINE VALUE
                  </Typography>
                  <Typography variant="body2" fontWeight={800} color={brandColors.midnight} sx={{ fontSize: '0.82rem' }}>
                    {formatCurrency(filteredTotal)}
                  </Typography>
                </Box>
                <Box sx={{ px: 1.3, py: 0.45, borderRadius: 2, bgcolor: '#FDF2F8', border: '1px solid #FBCFE8' }}>
                  <Typography variant="caption" color="#64748B" fontWeight={600} sx={{ fontSize: '0.66rem', display: 'block', lineHeight: 1.1 }}>
                    WEIGHTED FORECAST
                  </Typography>
                  <Typography variant="body2" fontWeight={800} color="#BE185D" sx={{ fontSize: '0.82rem' }}>
                    {formatCurrency(weightedForecast)}
                  </Typography>
                </Box>
                <Box sx={{ px: 1.3, py: 0.45, borderRadius: 2, bgcolor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                  <Typography variant="caption" color="#64748B" fontWeight={600} sx={{ fontSize: '0.66rem', display: 'block', lineHeight: 1.1 }}>
                    WIN RATE
                  </Typography>
                  <Typography variant="body2" fontWeight={800} color="#15803D" sx={{ fontSize: '0.82rem' }}>
                    {pipeWinRate}% ({filteredDeals.length} open)
                  </Typography>
                </Box>
                <Button
                  size="small"
                  onClick={() => setClosedDealsOpen(true)}
                  startIcon={<CheckIcon sx={{ fontSize: 15 }} />}
                  sx={{
                    px: 1.4,
                    py: 0.65,
                    borderRadius: 2,
                    bgcolor: '#DCFCE7',
                    color: '#15803D',
                    border: '1px solid #86EFAC',
                    fontWeight: 800,
                    fontSize: '0.76rem',
                    '&:hover': { bgcolor: '#BBF7D0' },
                  }}
                >
                  Closed Deals ({closedWonDeals.length})
                </Button>
              </Box>
            </Box>

            {/* Row 2: Segmented Filter Chips, Search, Grid Settings & 3-Way View Switcher */}
            <Box
              sx={{
                px: 2,
                py: 0.9,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
                bgcolor: 'rgba(248, 250, 252, 0.7)',
              }}
            >
              {/* Segmented Filter Chips */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, flexWrap: 'wrap' }}>
                {(
                  [
                    { key: 'all', label: 'All Open & Active' },
                    { key: 'open', label: 'Open Only' },
                    { key: 'lost', label: 'Closed Lost' },
                  ] as const
                ).map((item) => {
                  const active = filterMode === item.key;
                  return (
                    <Chip
                      key={item.key}
                      label={item.label}
                      size="small"
                      onClick={() => setFilterMode(item.key)}
                      sx={{
                        height: 26,
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        bgcolor: active ? brandColors.electricViolet : '#FFFFFF',
                        color: active ? '#FFFFFF' : '#475569',
                        border: active ? `1px solid ${brandColors.electricViolet}` : '1px solid #E2E8F0',
                        '&:hover': { bgcolor: active ? brandColors.royalIndigo : brandColors.tintMist },
                      }}
                    />
                  );
                })}
              </Box>

              {/* Right Controls: Search, Sort, Grid Settings, View Switcher, Import, + Deal */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, flexWrap: 'wrap' }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    bgcolor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 2,
                    px: 1.1,
                    py: 0.25,
                    width: { xs: 160, sm: 210 },
                  }}
                >
                  <SearchIcon sx={{ fontSize: 15, color: brandColors.electricViolet, mr: 0.6 }} />
                  <InputBase
                    value={dealSearch}
                    onChange={(e) => setDealSearch(e.target.value)}
                    placeholder="Search deals, accounts..."
                    sx={{ fontSize: '0.75rem', width: '100%' }}
                  />
                </Box>

                <Button
                  size="small"
                  variant="outlined"
                  onClick={(e) => setSortAnchorEl(e.currentTarget)}
                  endIcon={<ArrowDownIcon sx={{ fontSize: 15 }} />}
                  sx={{
                    bgcolor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    color: brandColors.midnight,
                    fontSize: '0.73rem',
                    py: 0.35,
                    px: 1.2,
                  }}
                >
                  Sort: {sortBy === 'created' ? 'Newest' : sortBy === 'amount' ? 'Value' : 'Close Date'}
                </Button>
                <Menu
                  anchorEl={sortAnchorEl}
                  open={Boolean(sortAnchorEl)}
                  onClose={() => setSortAnchorEl(null)}
                  PaperProps={{ sx: { borderRadius: 2, border: '1px solid #E2E8F0' } }}
                >
                  <MenuItem onClick={() => { setSortBy('created'); setSortAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Newest First</MenuItem>
                  <MenuItem onClick={() => { setSortBy('amount'); setSortAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Highest Value</MenuItem>
                  <MenuItem onClick={() => { setSortBy('closeDate'); setSortAnchorEl(null); }} sx={{ fontSize: '0.78rem' }}>Expected Close Date</MenuItem>
                </Menu>

                {/* Interactive Grid Settings Button & Popover */}
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<GridSettingsIcon sx={{ fontSize: 15 }} />}
                  onClick={(e) => setGridSettingsAnchor(e.currentTarget)}
                  sx={{
                    bgcolor: '#FFFFFF',
                    borderColor: brandColors.pastelLilac,
                    color: brandColors.royalIndigo,
                    fontSize: '0.73rem',
                    py: 0.35,
                    px: 1.2,
                  }}
                >
                  Grid Settings
                </Button>
                <Popover
                  open={Boolean(gridSettingsAnchor)}
                  anchorEl={gridSettingsAnchor}
                  onClose={() => setGridSettingsAnchor(null)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                  PaperProps={{
                    sx: {
                      p: 2,
                      width: 280,
                      borderRadius: 2.5,
                      border: `1px solid ${brandColors.pastelLilac}`,
                      boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
                    },
                  }}
                >
                  <Typography variant="subtitle2" fontWeight={800} color={brandColors.midnight} sx={{ mb: 1.2 }}>
                    Board & Grid Settings
                  </Typography>

                  <Typography variant="caption" fontWeight={700} color="#64748B" display="block" sx={{ mb: 0.5 }}>
                    COLUMN WIDTH
                  </Typography>
                  <ToggleButtonGroup
                    value={columnDensity}
                    exclusive
                    fullWidth
                    size="small"
                    onChange={(_, v) => v && setColumnDensity(v)}
                    sx={{ mb: 1.5, height: 28 }}
                  >
                    <ToggleButton value="compact" sx={{ fontSize: '0.7rem', textTransform: 'none' }}>Compact</ToggleButton>
                    <ToggleButton value="comfortable" sx={{ fontSize: '0.7rem', textTransform: 'none' }}>Standard</ToggleButton>
                    <ToggleButton value="wide" sx={{ fontSize: '0.7rem', textTransform: 'none' }}>Wide</ToggleButton>
                  </ToggleButtonGroup>

                  <Typography variant="caption" fontWeight={700} color="#64748B" display="block" sx={{ mb: 0.5 }}>
                    CARD STYLE
                  </Typography>
                  <ToggleButtonGroup
                    value={cardDensity}
                    exclusive
                    fullWidth
                    size="small"
                    onChange={(_, v) => v && setCardDensity(v)}
                    sx={{ mb: 1.5, height: 28 }}
                  >
                    <ToggleButton value="detailed" sx={{ fontSize: '0.7rem', textTransform: 'none' }}>Detailed</ToggleButton>
                    <ToggleButton value="compact" sx={{ fontSize: '0.7rem', textTransform: 'none' }}>Compact</ToggleButton>
                  </ToggleButtonGroup>

                  <Divider sx={{ my: 1 }} />
                  <FormControlLabel
                    control={<Switch size="small" checked={showClosedStages} onChange={(e) => setShowClosedStages(e.target.checked)} />}
                    label={<Typography variant="caption" fontWeight={600}>Show Closed Won / Lost</Typography>}
                  />
                  <FormControlLabel
                    control={<Switch size="small" checked={showStageProgress} onChange={(e) => setShowStageProgress(e.target.checked)} />}
                    label={<Typography variant="caption" fontWeight={600}>Show Stage Progress Bars</Typography>}
                  />
                </Popover>

                {/* 3-Way View Switcher: Board | Grid Matrix | Table */}
                <ToggleButtonGroup
                  value={viewMode}
                  exclusive
                  onChange={(_, v) => v && setViewMode(v)}
                  size="small"
                  sx={{ height: 30, bgcolor: '#FFFFFF' }}
                >
                  <ToggleButton value="board" sx={{ px: 1 }}>
                    <Tooltip title="Kanban Board"><BoardIcon sx={{ fontSize: 16 }} /></Tooltip>
                  </ToggleButton>
                  <ToggleButton value="grid" sx={{ px: 1 }}>
                    <Tooltip title="Deal Card Matrix Grid"><GridIcon sx={{ fontSize: 16 }} /></Tooltip>
                  </ToggleButton>
                  <ToggleButton value="table" sx={{ px: 1 }}>
                    <Tooltip title="Table View"><TableIcon sx={{ fontSize: 16 }} /></Tooltip>
                  </ToggleButton>
                </ToggleButtonGroup>

                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<UploadIcon sx={{ fontSize: 15 }} />}
                  onClick={() => setImportOpen(true)}
                  sx={{
                    display: { xs: 'none', sm: 'inline-flex' },
                    bgcolor: '#FFFFFF',
                    borderColor: brandColors.pastelLilac,
                    color: brandColors.electricViolet,
                    fontSize: '0.73rem',
                    py: 0.35,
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
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    py: 0.4,
                    px: 1.6,
                    borderRadius: 2,
                  }}
                >
                  + Deal
                </Button>
              </Box>
            </Box>
          </Card>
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
          /* CASE B: NORMAL ACTIVE PIPELINE BOARD                          */
          /* ------------------------------------------------------------- */
          <>
            {viewMode === 'board' ? (
              <Box
                ref={boardScrollRef}
                onMouseDown={(e) => {
                  const target = e.target as HTMLElement;
                  // Only pan when clicking empty board background (not cards/buttons/inputs)
                  if (target.closest('[draggable="true"], button, input, a, .MuiChip-root')) return;
                  if (!boardScrollRef.current) return;
                  panStateRef.current = {
                    active: true,
                    startX: e.pageX - boardScrollRef.current.offsetLeft,
                    scrollLeft: boardScrollRef.current.scrollLeft,
                  };
                }}
                onMouseMove={(e) => {
                  if (!panStateRef.current.active || !boardScrollRef.current) return;
                  e.preventDefault();
                  const x = e.pageX - boardScrollRef.current.offsetLeft;
                  const walk = (x - panStateRef.current.startX) * 1.2;
                  boardScrollRef.current.scrollLeft = panStateRef.current.scrollLeft - walk;
                }}
                onMouseUp={() => {
                  panStateRef.current.active = false;
                }}
                onMouseLeave={() => {
                  panStateRef.current.active = false;
                }}
                sx={{
                  display: 'flex',
                  gap: 1.6,
                  overflowX: 'auto',
                  scrollSnapType: { xs: 'x mandatory', md: 'none' },
                  flexGrow: 1,
                  pb: 1.5,
                  height: { xs: 'auto', md: 'calc(100% - 115px)' },
                  scrollbarWidth: 'thin',
                  scrollbarColor: 'rgba(2, 132, 199, 0.25) transparent',
                  '&::-webkit-scrollbar': { height: 10 },
                  '&::-webkit-scrollbar-track': {
                    bgcolor: 'transparent',
                    borderRadius: 6,
                  },
                  '&:hover::-webkit-scrollbar-track': {
                    bgcolor: 'rgba(224, 242, 254, 0.7)',
                  },
                  '&::-webkit-scrollbar-thumb': {
                    bgcolor: 'rgba(2, 132, 199, 0.28)',
                    borderRadius: 6,
                    border: '2px solid transparent',
                    backgroundClip: 'content-box',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                    '&:hover': {
                      bgcolor: brandColors.electricViolet,
                    },
                    '&:active': {
                      bgcolor: brandColors.royalIndigo,
                    },
                  },
                }}
              >
                {visibleStages.map((st: any) => {
                  const stageDeals = filteredDeals.filter((d) => d.stageId === st.id);
                  const stageTotal = stageDeals.reduce((sum, d) => sum + (d.amount || 0), 0);
                  const prob = stageDeals.length > 0 ? (stageProbMap.get(st.id) ?? 0) : 0;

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
                          const isFinalStage = visibleStages[visibleStages.length - 1]?.id === st.id;
                          if (isFinalStage) {
                            executeMove(deal.id, 'won');
                          } else {
                            handleOpenMove(deal, st.id);
                          }
                        }
                      }}
                      sx={{
                        flex: { xs: '0 0 84vw', sm: `0 0 ${columnWidth}px` },
                        width: { xs: '84vw', sm: columnWidth },
                        scrollSnapAlign: 'start',
                        bgcolor: dragOverStageId === st.id ? 'rgba(224, 242, 254, 0.85)' : 'rgba(255, 255, 255, 0.72)',
                        backdropFilter: 'blur(12px)',
                        borderRadius: 3,
                        border: dragOverStageId === st.id ? `2px dashed ${brandColors.electricViolet}` : '1px solid rgba(186, 230, 253, 0.85)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {/* Stage Header */}
                      <Box>
                        <Box sx={{ p: 1.5, borderBottom: '1px solid rgba(226, 232, 240, 0.7)' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.8 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, minWidth: 0 }}>
                              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: st.color || brandColors.electricViolet, flexShrink: 0 }} />
                              <Typography variant="subtitle2" fontWeight={800} color={brandColors.midnight} noWrap sx={{ fontSize: '0.84rem' }}>
                                {st.name}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                              {visibleStages[visibleStages.length - 1]?.id === st.id && stageDeals.length > 0 && (
                                <Tooltip title="Move all completed deals to Closed Deals">
                                  <Chip
                                    label="Close All ✓"
                                    size="small"
                                    onClick={() => stageDeals.forEach((sd) => executeMove(sd.id, 'won'))}
                                    sx={{
                                      height: 20,
                                      fontSize: '0.64rem',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                      bgcolor: '#DCFCE7',
                                      color: '#15803D',
                                      '&:hover': { bgcolor: '#BBF7D0' },
                                    }}
                                  />
                                </Tooltip>
                              )}
                              <Chip
                                label={stageDeals.length}
                                size="small"
                                sx={{
                                  height: 20,
                                  minWidth: 24,
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  bgcolor: brandColors.tintMist,
                                  color: brandColors.royalIndigo,
                                }}
                              />
                            </Box>
                          </Box>

                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.7 }}>
                            <Typography variant="caption" sx={{ color: brandColors.electricViolet, fontSize: '0.76rem', fontWeight: 800 }}>
                              {formatCurrency(stageTotal)}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#64748B', fontSize: '0.68rem', fontWeight: 600 }}>
                              {prob}% prob.
                            </Typography>
                          </Box>

                          {showStageProgress && (
                            <LinearProgress
                              variant="determinate"
                              value={prob}
                              sx={{
                                mt: 0.7,
                                height: 4,
                                borderRadius: 2,
                                bgcolor: '#E2E8F0',
                                '& .MuiLinearProgress-bar': {
                                  borderRadius: 2,
                                  bgcolor: st.color || brandColors.electricViolet,
                                },
                              }}
                            />
                          )}
                        </Box>

                        {/* Stage Deal Cards or Interactive Drop-Zone Empty State */}
                        <Box
                          sx={{
                            p: 1.1,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 1.1,
                            maxHeight: 'calc(100vh - 280px)',
                            overflowY: 'auto',
                            minHeight: 190,
                            '&::-webkit-scrollbar': { width: 5 },
                            '&::-webkit-scrollbar-thumb': { bgcolor: '#CBD5E1', borderRadius: 3 },
                          }}
                        >
                          {stageDeals.length === 0 ? (
                            <Box
                              onClick={() => handleOpenAddForStage(st.id)}
                              sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                height: 150,
                                textAlign: 'center',
                                borderRadius: 2.5,
                                border: '1.5px dashed #CBD5E1',
                                bgcolor: 'rgba(248, 250, 252, 0.7)',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                '&:hover': {
                                  borderColor: brandColors.electricViolet,
                                  bgcolor: 'rgba(224, 242, 254, 0.45)',
                                },
                              }}
                            >
                              <AddIcon sx={{ fontSize: 22, color: brandColors.electricViolet, mb: 0.5 }} />
                              <Typography variant="caption" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.75rem' }}>
                                {visibleStages[visibleStages.length - 1]?.id === st.id
                                  ? 'Drop deal here to Close & Win 🎉'
                                  : `Add Deal to ${st.name}`}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.67rem' }}>
                                or drag a card here
                              </Typography>
                            </Box>
                          ) : (
                            stageDeals.map((d) => (
                              <Card
                                key={d.id}
                                draggable
                                onClick={() => setInspectedDeal(d)}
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
                                  p: cardDensity === 'compact' ? 1 : 1.35,
                                  bgcolor: '#FFFFFF',
                                  borderRadius: 2.5,
                                  border: '1px solid #E2E8F0',
                                  borderLeft: `4px solid ${st.color || brandColors.electricViolet}`,
                                  boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
                                  cursor: 'pointer',
                                  opacity: draggedDealId === d.id ? 0.55 : 1,
                                  transition: 'all 0.15s ease',
                                  '&:hover': {
                                    boxShadow: '0 8px 20px rgba(2, 132, 199, 0.12)',
                                    borderColor: brandColors.pastelLilac,
                                    transform: 'translateY(-2px)',
                                  },
                                }}
                              >
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 0.5 }}>
                                  <Typography variant="body2" fontWeight={700} color={brandColors.midnight} sx={{ fontSize: '0.84rem', lineHeight: 1.25 }}>
                                    {d.name}
                                  </Typography>
                                  <Chip
                                    label={formatCurrency(d.amount)}
                                    size="small"
                                    sx={{
                                      height: 20,
                                      fontSize: '0.7rem',
                                      fontWeight: 800,
                                      bgcolor: brandColors.tintMist,
                                      color: brandColors.royalIndigo,
                                      flexShrink: 0,
                                    }}
                                  />
                                </Box>

                                {cardDensity === 'detailed' && (
                                  <>
                                    {(d.companyName || d.contactName) && (
                                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 0.7 }}>
                                        <BusinessIcon sx={{ fontSize: 13, color: '#EC4899' }} />
                                        <Typography variant="caption" color="text.secondary" noWrap sx={{ fontSize: '0.72rem', fontWeight: 500 }}>
                                          {[d.companyName, d.contactName].filter(Boolean).join(' • ')}
                                        </Typography>
                                      </Box>
                                    )}

                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.5 }}>
                                      {d.expectedClose ? (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                                          <CalendarIcon sx={{ fontSize: 12, color: '#D97706' }} />
                                          <Typography variant="caption" sx={{ fontSize: '0.68rem', color: '#D97706', fontWeight: 600 }}>
                                            {d.expectedClose.split('T')[0]}
                                          </Typography>
                                        </Box>
                                      ) : (
                                        <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.68rem' }}>
                                          No close date
                                        </Typography>
                                      )}

                                      <Button
                                        size="small"
                                        endIcon={
                                          visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1 ? (
                                            <CheckIcon sx={{ fontSize: 12 }} />
                                          ) : (
                                            <MoveIcon sx={{ fontSize: 12 }} />
                                          )
                                        }
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleAdvanceDeal(d);
                                        }}
                                        sx={{
                                          fontSize: '0.68rem',
                                          color:
                                            visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1
                                              ? '#16A34A'
                                              : brandColors.electricViolet,
                                          fontWeight: 700,
                                          py: 0.1,
                                          px: 0.8,
                                          minWidth: 0,
                                        }}
                                      >
                                        {visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1
                                          ? 'Complete'
                                          : 'Advance'}
                                      </Button>
                                    </Box>
                                  </>
                                )}
                              </Card>
                            ))
                          )}
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            ) : viewMode === 'grid' ? (
              /* Deal Card Matrix Grid View */
              <Box
                sx={{
                  flexGrow: 1,
                  overflowY: 'auto',
                  pb: 2,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: 1.8,
                  alignContent: 'start',
                }}
              >
                {filteredDeals.length === 0 ? (
                  <Card sx={{ gridColumn: '1 / -1', p: 5, textAlign: 'center', border: '1px dashed #CBD5E1', bgcolor: 'rgba(255,255,255,0.75)' }}>
                    <Typography variant="subtitle1" fontWeight={700} color={brandColors.midnight}>
                      No deals match your current filter
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Try adjusting your search or create a new opportunity.
                    </Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenAddForStage(currentStages[0]?.id || 'new')}>
                      Create Deal
                    </Button>
                  </Card>
                ) : (
                  filteredDeals.map((d) => {
                    const stObj = currentStages.find((s: any) => s.id === d.stageId);
                    const prob = stageProbMap.get(d.stageId) ?? 25;
                    return (
                      <Card
                        key={d.id}
                        onClick={() => setInspectedDeal(d)}
                        sx={{
                          p: 2,
                          borderRadius: 3,
                          border: '1px solid #E2E8F0',
                          borderTop: `4px solid ${stObj?.color || brandColors.electricViolet}`,
                          bgcolor: 'rgba(255, 255, 255, 0.92)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          '&:hover': {
                            borderColor: brandColors.electricViolet,
                            boxShadow: '0 10px 24px rgba(2, 132, 199, 0.12)',
                            transform: 'translateY(-2px)',
                          },
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                          <Chip
                            label={stObj?.name || 'Open'}
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: '0.66rem',
                              fontWeight: 700,
                              bgcolor: brandColors.tintMist,
                              color: brandColors.royalIndigo,
                            }}
                          />
                          <Typography variant="subtitle2" fontWeight={800} color={brandColors.electricViolet}>
                            {formatCurrency(d.amount)}
                          </Typography>
                        </Box>

                        <Typography variant="subtitle1" fontWeight={800} color={brandColors.midnight} sx={{ mb: 0.6, lineHeight: 1.25 }}>
                          {d.name}
                        </Typography>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 1.2 }}>
                          <Avatar sx={{ width: 22, height: 22, fontSize: '0.68rem', bgcolor: '#FCE7F3', color: '#BE185D', fontWeight: 700 }}>
                            {(d.companyName || d.contactName || 'D')[0]?.toUpperCase()}
                          </Avatar>
                          <Typography variant="caption" color="text.secondary" noWrap fontWeight={600}>
                            {d.companyName || d.contactName || 'No account linked'}
                          </Typography>
                        </Box>

                        <LinearProgress
                          variant="determinate"
                          value={prob}
                          sx={{
                            height: 5,
                            borderRadius: 3,
                            bgcolor: '#F1F5F9',
                            mb: 1.2,
                            '& .MuiLinearProgress-bar': { bgcolor: stObj?.color || brandColors.electricViolet },
                          }}
                        />

                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>
                            {d.expectedClose ? `Close: ${d.expectedClose.split('T')[0]}` : `${prob}% probability`}
                          </Typography>
                          <Button
                            size="small"
                            endIcon={
                              visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1 ? (
                                <CheckIcon sx={{ fontSize: 13 }} />
                              ) : (
                                <MoveIcon sx={{ fontSize: 13 }} />
                              )
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdvanceDeal(d);
                            }}
                            sx={{
                              fontSize: '0.72rem',
                              py: 0.2,
                              px: 1,
                              color:
                                visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1
                                  ? '#16A34A'
                                  : brandColors.electricViolet,
                              fontWeight: 700,
                            }}
                          >
                            {visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1
                              ? 'Complete'
                              : 'Advance'}
                          </Button>
                        </Box>
                      </Card>
                    );
                  })
                )}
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
                      filteredDeals.map((d) => {
                        const stObj = currentStages.find((s: any) => s.id === d.stageId);
                        return (
                        <TableRow key={d.id} hover sx={{ cursor: 'pointer' }} onClick={() => setInspectedDeal(d)}>
                          <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem', color: brandColors.midnight }}>
                            {d.name}
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.75rem' }}>{d.companyName || '—'}</TableCell>
                          <TableCell>
                            <Chip
                              label={stObj?.name || d.stageId?.replace(/_/g, ' ').toUpperCase()}
                              size="small"
                              sx={{
                                fontSize: '0.66rem',
                                height: 20,
                                fontWeight: 700,
                                bgcolor: brandColors.tintMist,
                                color: brandColors.royalIndigo,
                                borderLeft: `3px solid ${stObj?.color || brandColors.electricViolet}`,
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem', color: brandColors.electricViolet }}>
                            {formatCurrency(d.amount)}
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.72rem' }}>{d.expectedClose?.split('T')[0] || '—'}</TableCell>
                          <TableCell align="right">
                            <Button
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAdvanceDeal(d);
                              }}
                              sx={{
                                fontSize: '0.7rem',
                                textTransform: 'none',
                                fontWeight: 700,
                                color:
                                  visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1
                                    ? '#16A34A'
                                    : brandColors.electricViolet,
                              }}
                            >
                              {visibleStages.findIndex((s: any) => s.id === d.stageId) === visibleStages.length - 1
                                ? 'Complete ✓'
                                : 'Advance'}
                            </Button>
                          </TableCell>
                        </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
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
            <Button onClick={() => setAddOpen(false)} disabled={addLoading} color="inherit" sx={{ textTransform: 'none' }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={addLoading}
              sx={{ minWidth: 124, bgcolor: brandColors.electricViolet, '&:hover': { bgcolor: brandColors.royalIndigo }, textTransform: 'none' }}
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

      {/* 2.5s Center-Screen Party Poppers & Celebration Papers Animation */}
      {cheerBanner && (
        <DealCelebrationOverlay
          dealName={cheerBanner.dealName}
          formattedAmount={formatCurrency(cheerBanner.amount)}
        />
      )}

      {/* Last-Stage Complete or Discard Deal Dialog */}
      <Dialog open={Boolean(closeChoiceDeal)} onClose={() => setCloseChoiceDeal(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, color: brandColors.midnight, pb: 0.5 }}>
          Complete Final Stage
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            <strong>{closeChoiceDeal?.name}</strong> ({formatCurrency(closeChoiceDeal?.amount || 0)}) is at the final stage of{' '}
            <strong>{activePipeline?.name || 'this pipeline'}</strong>. How would you like to close it?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, display: 'flex', justifyContent: 'space-between' }}>
          <Button
            variant="outlined"
            color="error"
            onClick={() => {
              const deal = closeChoiceDeal;
              setCloseChoiceDeal(null);
              if (deal) {
                const lostSt = currentStages.find((s: any) => s.type === 'lost' || s.id === 'lost');
                handleOpenMove(deal, lostSt?.id || 'lost');
              }
            }}
            sx={{ fontWeight: 700 }}
          >
            Discard / Lost
          </Button>
          <Button
            variant="contained"
            startIcon={<CheckIcon />}
            onClick={() => {
              const deal = closeChoiceDeal;
              setCloseChoiceDeal(null);
              if (deal) {
                executeMove(deal.id, 'won');
              }
            }}
            sx={{ fontWeight: 700 }}
          >
            Close & Win Deal
          </Button>
        </DialogActions>
      </Dialog>

      {/* Closed / Completed Deals Slide-Over Section */}
      <Drawer
        anchor="right"
        open={closedDealsOpen}
        onClose={() => setClosedDealsOpen(false)}
        sx={{ zIndex: 1400 }}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 460 },
            bgcolor: '#FFFFFF',
            borderLeft: `1px solid ${brandColors.pastelLilac}`,
            p: 2.5,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexShrink: 0 }}>
          <Box>
            <Typography variant="h6" fontWeight={800} color={brandColors.midnight}>
              Closed & Completed Deals
            </Typography>
            <Typography variant="caption" color="#15803D" fontWeight={700}>
              {closedWonDeals.length} won {closedWonDeals.length === 1 ? 'deal' : 'deals'} • Total: {formatCurrency(closedWonTotal)}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setClosedDealsOpen(false)}>
            <BackIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Dropdown Controls for High Volume of Closed Deals */}
        {closedWonDeals.length > 0 && (
          <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexShrink: 0 }}>
            <TextField
              select
              size="small"
              label="Select / Jump to Deal"
              value={closedDealFilterId}
              onChange={(e) => setClosedDealFilterId(e.target.value)}
              sx={{ flex: 1.4 }}
            >
              <MenuItem value="">All Closed Deals ({closedWonDeals.length})</MenuItem>
              {closedWonDeals.map((cd) => (
                <MenuItem key={cd.id} value={cd.id}>
                  {cd.name} — {formatCurrency(cd.amount || 0)}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="Sort"
              value={closedDealsSort}
              onChange={(e) => setClosedDealsSort(e.target.value as any)}
              sx={{ flex: 1 }}
            >
              <MenuItem value="newest">Newest</MenuItem>
              <MenuItem value="highest">Highest Value</MenuItem>
              <MenuItem value="lowest">Lowest Value</MenuItem>
            </TextField>
          </Box>
        )}

        <Divider sx={{ mb: 1.5, flexShrink: 0 }} />
        {closedWonDeals.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6, bgcolor: '#F8FAFC', borderRadius: 2, border: '1px dashed #CBD5E1' }}>
            <Typography variant="body2" color="text.secondary" fontWeight={600}>
              No closed deals yet. Complete a deal from the final stage to see it here!
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              pr: 0.5,
              pb: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.2,
              '&::-webkit-scrollbar': { width: 6 },
              '&::-webkit-scrollbar-thumb': { bgcolor: brandColors.pastelLilac, borderRadius: 3 },
            }}
          >
            {closedWonDeals
              .filter((cd) => !closedDealFilterId || cd.id === closedDealFilterId)
              .slice()
              .sort((a, b) => {
                if (closedDealsSort === 'highest') return Number(b.amount || 0) - Number(a.amount || 0);
                if (closedDealsSort === 'lowest') return Number(a.amount || 0) - Number(b.amount || 0);
                return new Date(b.closedAt || b.updatedAt || 0).getTime() - new Date(a.closedAt || a.updatedAt || 0).getTime();
              })
              .map((cd) => (
                <Card
                  key={cd.id}
                  sx={{
                    flexShrink: 0,
                    p: 1.6,
                    border: '1px solid #BBF7D0',
                    borderLeft: '4px solid #16A34A',
                    bgcolor: '#F0FDF4',
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" fontWeight={800} color={brandColors.midnight} noWrap>
                        {cd.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                        {cd.companyName || cd.contactName || 'Completed Deal'}
                      </Typography>
                    </Box>
                    <Typography variant="subtitle2" fontWeight={800} color="#15803D" sx={{ flexShrink: 0 }}>
                      {formatCurrency(cd.amount || 0)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1.2, pt: 0.8, borderTop: '1px dashed #BBF7D0' }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Closed: {cd.closedAt ? cd.closedAt.split('T')[0] : 'Recently'}
                    </Typography>
                    <Button
                      size="small"
                      onClick={() => {
                        const firstOpen = visibleStages[0]?.id || 'new';
                        executeMove(cd.id, firstOpen);
                        setClosedDealsOpen(false);
                      }}
                      sx={{ fontSize: '0.72rem', py: 0.2, px: 1, color: brandColors.electricViolet, fontWeight: 700 }}
                    >
                      Reopen to Pipeline
                    </Button>
                  </Box>
                </Card>
              ))}
          </Box>
        )}
      </Drawer>

      {/* Bigin Slide-Over Deal Detail Drawer */}
      <DealDetailDrawer
        deal={inspectedDeal}
        stages={currentStages}
        currency={workspace?.currency}
        onClose={() => setInspectedDeal(null)}
        onMoveStage={(d, targetStageId) => {
          setInspectedDeal(null);
          handleOpenMove(d, targetStageId);
        }}
      />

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
