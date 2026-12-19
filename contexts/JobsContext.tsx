import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { AuthContext } from '@/contexts/AuthContext';
import { useContext } from 'react';
import { withTimeout } from '@/utils/asyncTimeout';
import { deferUntilAfterFirstPaint, getDeferredSupabaseClient, type DeferredSupabaseClient } from '@/utils/deferredSupabase';

export interface LineItem {
  date?: string | null;       // YYYY-MM-DD
  location?: string | null;
  description: string;
  hours: number;
  rate: number;               // £ per hour; amount = hours * rate
}

export interface PrivateJob {
  id: string;
  contractor_id: string;
  title: string;
  customer: string;
  description: string;
  status: string;
  total: number;
  labour: number;
  materials: number;
  vat: number;
  materials_items: { name: string; qty: number; price: number; unit?: string; got?: boolean }[];
  line_items: LineItem[];
  trades: string[];
  scheduled_date: string | null;
  location: string | null;
  receipts: string[];
  progress_photos?: string[];
  invoiced_at: string | null;
  paid_at: string | null;
  created_at: string;
  source_job_post_id: string | null;
  // Hourly jobs
  job_type: 'fixed' | 'hourly';
  hourly_rate: number | null;
  estimated_hours: number | null;
  actual_hours: number | null;
}

interface JobsContextType {
  privateJobs: PrivateJob[];
  loading: boolean;
  addPrivateJob: (job: Omit<PrivateJob, 'id' | 'created_at'>) => Promise<void>;
  updatePrivateJob: (id: string, data: Partial<PrivateJob>) => Promise<void>;
  deletePrivateJob: (id: string) => Promise<void>;
  refreshJobs: () => Promise<void>;
}

export const JobsContext = createContext<JobsContextType | undefined>(undefined);

const JOBS_SYNC_TIMEOUT_MS = 8000;

export function JobsProvider({ children }: { children: ReactNode }) {
  const auth = useContext(AuthContext);
  const [privateJobs, setPrivateJobs] = useState<PrivateJob[]>([]);
  const [loading, setLoading] = useState(false);

  const [supabase, setSupabase] = useState<DeferredSupabaseClient | null>(null);
  const user = auth?.user ?? null;

  useEffect(() => {
    if (!user) return;

    let canceled = false;
    const cancelDeferredStartup = deferUntilAfterFirstPaint(() => {
      if (canceled) return;
      getDeferredSupabaseClient()
        .then((client) => {
          if (!canceled) setSupabase(client);
        })
        .catch((error) => {
          console.warn('[JobsContext] Supabase client unavailable; skipping background sync:', error);
        });
    });

    return () => {
      canceled = true;
      cancelDeferredStartup();
    };
  }, [user?.id]);

  const refreshJobs = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error } = await withTimeout(
      supabase
        .from('private_jobs')
        .select('*')
        .eq('contractor_id', user.id)
        .order('created_at', { ascending: false }),
      JOBS_SYNC_TIMEOUT_MS,
      `[JobsContext] Timed out syncing private jobs after ${JOBS_SYNC_TIMEOUT_MS}ms`
    );
    if (!error && data) {
      setPrivateJobs(data.map(j => ({
        ...j,
        materials_items: j.materials_items || [],
        line_items: j.line_items || [],
        trades: j.trades || [],
        scheduled_date: j.scheduled_date ?? null,
        location: j.location ?? null,
        receipts: j.receipts || [],
        progress_photos: j.progress_photos || [],
        job_type: j.job_type ?? 'fixed',
        hourly_rate: j.hourly_rate ?? null,
        estimated_hours: j.estimated_hours ?? null,
        actual_hours: j.actual_hours ?? null,
      })));
    }
  }, [supabase, user?.id]);

  useEffect(() => {
    if (!supabase) return;
    if (!user) {
      setPrivateJobs([]);
      return;
    }
    setLoading(true);
    refreshJobs()
      .catch((reason) => console.warn('[JobsContext] Startup sync failed:', reason))
      .finally(() => setLoading(false));
  }, [supabase, user?.id]);

  // Conditional render for when Supabase is unavailable — placed after all hooks.
  if (!supabase) {
    return (
      <JobsContext.Provider value={{
        privateJobs: [],
        loading: false,
        addPrivateJob: async () => {},
        updatePrivateJob: async () => {},
        deletePrivateJob: async () => {},
        refreshJobs: async () => {},
      }}>
        {children}
      </JobsContext.Provider>
    );
  }

  const addPrivateJob = async (job: Omit<PrivateJob, 'id' | 'created_at'>) => {
    if (!user) throw new Error('You must be signed in to save a job.');
    const { data, error } = await supabase
      .from('private_jobs')
      .insert({ ...job, contractor_id: user.id })
      .select()
      .single();
    if (error) {
      console.warn('[JobsContext] addPrivateJob failed:', error.message);
      throw new Error(error.message);
    }
    if (data) {
      setPrivateJobs(prev => [{ ...data, materials_items: data.materials_items || [], line_items: data.line_items || [], trades: data.trades || [], scheduled_date: data.scheduled_date ?? null, location: data.location ?? null, receipts: data.receipts || [], progress_photos: data.progress_photos || [], job_type: data.job_type ?? 'fixed', hourly_rate: data.hourly_rate ?? null, estimated_hours: data.estimated_hours ?? null, actual_hours: data.actual_hours ?? null }, ...prev]);
    }
  };

  const updatePrivateJob = async (id: string, updates: Partial<PrivateJob>) => {
    const { error } = await supabase.from('private_jobs').update(updates).eq('id', id);
    if (error) {
      console.warn('[JobsContext] updatePrivateJob failed:', error.message);
      throw new Error(error.message);
    }
    setPrivateJobs(prev => prev.map(j => j.id === id ? { ...j, ...updates } : j));
  };

  const deletePrivateJob = async (id: string) => {
    const { error } = await supabase.from('private_jobs').delete().eq('id', id);
    if (!error) {
      setPrivateJobs(prev => prev.filter(j => j.id !== id));
    }
  };

  return (
    <JobsContext.Provider value={{
      privateJobs,
      loading,
      addPrivateJob,
      updatePrivateJob,
      deletePrivateJob,
      refreshJobs,
    }}>
      {children}
    </JobsContext.Provider>
  );
}
