import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type PdiLog = Tables<"pdi_logs">;

export const LOGS_PAGE_SIZE = 50;

export interface LogFiltros {
  search: string;
  categoria: string; // "todas" | 'dados' | 'acesso' | 'erro' | 'ia'
  nivel: string; // "todos" | 'info' | 'warning' | 'error'
  dataInicio: string; // yyyy-mm-dd | ""
  dataFim: string; // yyyy-mm-dd | ""
  page: number; // base 0
}

/**
 * Lê `pdi_logs` com filtros aplicados server-side e paginação.
 * RLS garante que só admin_geral recebe dados.
 */
export const useLogs = (filtros: LogFiltros) => {
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["pdi_logs", filtros],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let q = supabase
        .from("pdi_logs")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });

      if (filtros.categoria !== "todas") q = q.eq("categoria", filtros.categoria);
      if (filtros.nivel !== "todos") q = q.eq("nivel", filtros.nivel);

      if (filtros.dataInicio) {
        q = q.gte("created_at", new Date(`${filtros.dataInicio}T00:00:00`).toISOString());
      }
      if (filtros.dataFim) {
        q = q.lte("created_at", new Date(`${filtros.dataFim}T23:59:59.999`).toISOString());
      }

      const termo = filtros.search.trim();
      if (termo) {
        const s = `%${termo}%`;
        q = q.or(`user_email.ilike.${s},recurso.ilike.${s},acao.ilike.${s}`);
      }

      const from = filtros.page * LOGS_PAGE_SIZE;
      q = q.range(from, from + LOGS_PAGE_SIZE - 1);

      const { data, error, count } = await q;
      if (error) throw error;
      return { logs: (data ?? []) as PdiLog[], total: count ?? 0 };
    },
  });

  return {
    logs: data?.logs ?? [],
    total: data?.total ?? 0,
    isLoading,
    isFetching,
    pageSize: LOGS_PAGE_SIZE,
  };
};
