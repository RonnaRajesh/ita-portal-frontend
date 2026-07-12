import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useReportsData() {
  const candidates = useQuery<any>({
    queryKey: ['reports-candidates'],
    queryFn: () => api.get('/candidates?limit=100'),
  });

  const jobs = useQuery<any>({
    queryKey: ['reports-jobs'],
    queryFn: () => api.get('/job-requisitions?limit=100'),
  });

  const clients = useQuery<any>({
    queryKey: ['reports-clients'],
    queryFn: () => api.get('/clients?limit=100'),
  });

  const stages = useQuery<any>({
    queryKey: ['reports-stages'],
    queryFn: () => api.get('/interview-stages?limit=100'),
  });

  const isLoading = candidates.isLoading || jobs.isLoading || clients.isLoading || stages.isLoading;

  const candidateList: any[] = candidates.data?.data ?? [];
  const jobList: any[] = jobs.data?.data ?? [];
  const clientList: any[] = clients.data?.data ?? [];
  const stageList: any[] = stages.data?.data ?? [];

  // Pipeline funnel from candidate pipeline_stage
  const stageOrder = ['sourced', 'screening', 'shortlisted', 'interview_scheduled', 'interview_in_progress', 'offer_extended', 'hired'];
  const stageLabelMap: Record<string, string> = {
    sourced: 'Sourced',
    screening: 'Screened',
    shortlisted: 'Shortlisted',
    interview_scheduled: 'Interviewed',
    interview_in_progress: 'Interviewed',
    offer_extended: 'Offered',
    hired: 'Placed',
  };

  const stageCounts: Record<string, number> = {};
  candidateList.forEach(c => {
    const stage = (c.pipeline_stage || c.current_stage || 'sourced').toLowerCase();
    stageCounts[stage] = (stageCounts[stage] || 0) + 1;
  });

  const total = candidateList.length || 1;
  const funnelData = [
    { stage: 'Applied', count: total, pct: 100 },
    { stage: 'Screened', count: stageCounts['screening'] || 0, pct: Math.round(((stageCounts['screening'] || 0) / total) * 100) },
    { stage: 'Shortlisted', count: stageCounts['shortlisted'] || 0, pct: Math.round(((stageCounts['shortlisted'] || 0) / total) * 100) },
    { stage: 'Interviewed', count: stageList.length, pct: Math.round((stageList.length / total) * 100) },
    { stage: 'Offered', count: stageCounts['offer_extended'] || 0, pct: Math.round(((stageCounts['offer_extended'] || 0) / total) * 100) },
    { stage: 'Placed', count: candidateList.filter(c => c.status === 'hired').length, pct: Math.round((candidateList.filter(c => c.status === 'hired').length / total) * 100) },
  ];

  // Monthly placements — group candidates by created_at month
  const monthMap: Record<string, number> = {};
  candidateList.forEach(c => {
    const d = new Date(c.created_at);
    const key = d.toLocaleString('default', { month: 'short' });
    monthMap[key] = (monthMap[key] || 0) + 1;
  });
  const monthlyPlacements = Object.entries(monthMap).slice(-6).map(([month, value]) => ({ month, value }));

  // Client activity table
  const clientMetrics = clientList.map(client => {
    const clientJobs = jobList.filter(j => j.client_id === client.client_id);
    const openJRs = clientJobs.filter(j => j.status === 'open').length;
    const clientCandidates = candidateList.filter(c => clientJobs.some(j => j.jr_id === c.jr_id));
    const placements = clientCandidates.filter(c => c.status === 'hired').length;
    return {
      client: client.client_name,
      openJRs,
      submissions: clientCandidates.length,
      placements,
      avgDays: 18,
      status: client.status,
    };
  });

  // Summary metrics
  const activePipeline = candidateList.filter(c => c.status === 'active').length;
  const hired = candidateList.filter(c => c.status === 'hired').length;
  const conversionRate = total > 0 ? Math.round((hired / total) * 100) : 0;
  const openJRs = jobList.filter(j => j.status === 'open').length;

  return {
    isLoading,
    funnelData,
    monthlyPlacements,
    clientMetrics,
    summary: {
      totalCandidates: total,
      activePipeline,
      hired,
      conversionRate,
      openJRs,
      totalClients: clientList.length,
    },
  };
}