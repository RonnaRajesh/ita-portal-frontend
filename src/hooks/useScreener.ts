import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

// ── JR dropdown ──────────────────────────────────────────────────────────────

export interface JRListItem {
  jr_id: number;
  jr_title: string;
  client_id: number;
  status: string;
}

interface JRListResponse {
  success: boolean;
  data: JRListItem[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

export function useJRList() {
  return useQuery<JRListResponse>({
    queryKey: ['job-requisitions', 'screener-list'],
    queryFn: () => api.get('/job-requisitions?limit=100&status=open'),
  });
}

// ── Screened candidates for a JR ─────────────────────────────────────────────

export interface CandidateScore {
  matchScore: number;
  experienceFit: number;
  skillMatch: number;
}

export interface CandidateRecord {
  candidate_id: number;
  full_name: string;
  current_title: string | null;
  current_company: string | null;
  total_years_experience: number | null;
  education: string | null;
  skills: string[] | null;
  score: CandidateScore | null;
  skill_gaps: string[] | null;
  notes: string | null;
  status: 'active' | 'rejected' | 'hired' | 'withdrawn' | 'sourced';
  pipeline_stage: string | null;
  jr_id: number;
  resume_url: string | null;
}

interface CandidatesResponse {
  success: boolean;
  data: CandidateRecord[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

function parseJsonField<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export function useScreenedCandidates(jrId: string | undefined) {
  const query = useQuery<CandidatesResponse>({
    queryKey: ['candidates', 'by-jr', jrId],
    queryFn: () => api.get(`/candidates?jr_id=${jrId}&limit=100`),
    enabled: !!jrId,
  });

  const candidates = (query.data?.data ?? []).map((c) => ({
    ...c,
    skills: parseJsonField<string[]>(c.skills, []),
    score: parseJsonField<CandidateScore | null>(c.score, null),
    skill_gaps: parseJsonField<string[]>(c.skill_gaps, []),
  }));

  return { ...query, candidates };
}

// ── Upload + analyze ──────────────────────────────────────────────────────────

export interface ScreenerResult {
  candidate_id: number;
  name: string;
  fileName: string;
  matchScore: number;
  experienceFit: number;
  skillMatch: number;
  skillGaps: string[];
  recommendation: 'Shortlist' | 'Review' | 'Reject';
  reasoning: string;
  skills: string[];
  education: string | null;
  currentTitle: string | null;
  currentCompany: string | null;
  totalYearsExperience: number | null;
}

interface AnalyzeResponse {
  success: boolean;
  data: ScreenerResult[];
  errors: { fileName: string; error: string }[];
}

async function postFormData<T>(path: string, formData: FormData): Promise<T> {
  const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  let token: string | null = null;
  try {
    const auth = localStorage.getItem('ita-auth-storage');
    token = auth ? JSON.parse(auth)?.state?.token : null;
  } catch {
    token = null;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      // No Content-Type — the browser sets the multipart boundary automatically
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export function useAnalyzeCVs() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ jrId, files }: { jrId: string; files: File[] }) => {
      const formData = new FormData();
      formData.append('jr_id', jrId);
      files.forEach((f) => formData.append('cvs', f));
      return postFormData<AnalyzeResponse>('/screener/analyze', formData);
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['candidates', 'by-jr', variables.jrId] });
      qc.invalidateQueries({ queryKey: ['audit-log'] });
    },
  });
}

// ── Candidate status updates (shortlist / reject) ───────────────────────────

export function useUpdateCandidateStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ candidateId, ...data }: { candidateId: number; status?: string; pipeline_stage?: string }) =>
      api.put(`/candidates/${candidateId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['candidates'] });
      qc.invalidateQueries({ queryKey: ['audit-log'] });
    },
  });
}