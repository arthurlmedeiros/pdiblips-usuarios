import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLogs, type LogFiltros, type PdiLog } from "@/hooks/useLogs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Eye, ChevronLeft, ChevronRight, ShieldAlert } from "lucide-react";
import { format } from "date-fns";

const CATEGORIA_LABEL: Record<string, string> = {
  dados: "Dados",
  acesso: "Acesso",
  erro: "Erro",
  ia: "IA",
};

const categoriaBadgeClass = (c: string) => {
  switch (c) {
    case "dados":
      return "bg-blue-100 text-blue-700 hover:bg-blue-100";
    case "acesso":
      return "bg-emerald-100 text-emerald-700 hover:bg-emerald-100";
    case "erro":
      return "bg-red-100 text-red-700 hover:bg-red-100";
    case "ia":
      return "bg-violet-100 text-violet-700 hover:bg-violet-100";
    default:
      return "";
  }
};

const nivelBadgeVariant = (n: string): "default" | "secondary" | "destructive" | "outline" => {
  if (n === "error") return "destructive";
  if (n === "warning") return "secondary";
  return "outline";
};

const FILTROS_INICIAIS: LogFiltros = {
  search: "",
  categoria: "todas",
  nivel: "todos",
  dataInicio: "",
  dataFim: "",
  page: 0,
};

const Logs = () => {
  const { isAdmin } = useAuth();
  const [filtros, setFiltros] = useState<LogFiltros>(FILTROS_INICIAIS);
  const [detalhe, setDetalhe] = useState<PdiLog | null>(null);
  const { logs, total, isLoading, isFetching, pageSize } = useLogs(filtros);

  // Qualquer mudança de filtro reseta a página para 0
  const patch = (p: Partial<LogFiltros>) =>
    setFiltros((f) => ({ ...f, ...p, page: "page" in p ? (p.page as number) : 0 }));

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center gap-3">
        <ShieldAlert className="h-10 w-10 text-muted-foreground" />
        <h1 className="font-display font-bold text-xl text-foreground">Acesso restrito</h1>
        <p className="text-muted-foreground text-sm max-w-sm">
          Apenas administradores gerais podem visualizar os logs do sistema.
        </p>
      </div>
    );
  }

  const inicio = total === 0 ? 0 : filtros.page * pageSize + 1;
  const fim = Math.min(filtros.page * pageSize + logs.length, total);
  const temProxima = (filtros.page + 1) * pageSize < total;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-foreground">Logs do Sistema</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Auditoria de acessos, ações, erros e operações de IA da plataforma
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por usuário, recurso ou ação…"
                value={filtros.search}
                onChange={(e) => patch({ search: e.target.value })}
                className="pl-9"
              />
            </div>

            <Select value={filtros.categoria} onValueChange={(v) => patch({ categoria: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as categorias</SelectItem>
                <SelectItem value="dados">Dados (CRUD)</SelectItem>
                <SelectItem value="acesso">Acesso / Navegação</SelectItem>
                <SelectItem value="erro">Erros</SelectItem>
                <SelectItem value="ia">IA / Edge Functions</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filtros.nivel} onValueChange={(v) => patch({ nivel: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Nível" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os níveis</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={filtros.dataInicio}
                onChange={(e) => patch({ dataInicio: e.target.value })}
                aria-label="Data inicial"
              />
              <span className="text-muted-foreground text-sm">até</span>
              <Input
                type="date"
                value={filtros.dataFim}
                onChange={(e) => patch({ dataFim: e.target.value })}
                aria-label="Data final"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-muted-foreground text-sm">
              {isLoading ? "Carregando…" : `${total} registro(s)`}
            </p>
            <Button variant="ghost" size="sm" onClick={() => setFiltros(FILTROS_INICIAIS)}>
              Limpar filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data / Hora</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Recurso</TableHead>
                  <TableHead>Nível</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 7 }).map((__, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                      Nenhum registro encontrado para os filtros selecionados.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id} className={isFetching ? "opacity-60" : ""}>
                      <TableCell className="whitespace-nowrap text-sm">
                        {format(new Date(log.created_at), "dd/MM/yyyy HH:mm:ss")}
                      </TableCell>
                      <TableCell className="text-sm">
                        {log.user_email ?? <span className="text-muted-foreground">sistema</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={categoriaBadgeClass(log.categoria)}>
                          {CATEGORIA_LABEL[log.categoria] ?? log.categoria}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm font-mono">{log.acao}</TableCell>
                      <TableCell className="text-sm max-w-[220px] truncate" title={log.recurso ?? ""}>
                        {log.recurso ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={nivelBadgeVariant(log.nivel)}>{log.nivel}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => setDetalhe(log)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between mt-4">
            <p className="text-muted-foreground text-sm">
              {total === 0 ? "—" : `${inicio}–${fim} de ${total}`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={filtros.page === 0 || isFetching}
                onClick={() => patch({ page: filtros.page - 1 })}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!temProxima || isFetching}
                onClick={() => patch({ page: filtros.page + 1 })}
              >
                Próxima <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!detalhe} onOpenChange={(o) => !o && setDetalhe(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhe do log</DialogTitle>
            <DialogDescription>
              {detalhe && format(new Date(detalhe.created_at), "dd/MM/yyyy 'às' HH:mm:ss")}
            </DialogDescription>
          </DialogHeader>
          {detalhe && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <Campo label="Usuário" valor={detalhe.user_email ?? "sistema"} />
                <Campo label="Categoria" valor={CATEGORIA_LABEL[detalhe.categoria] ?? detalhe.categoria} />
                <Campo label="Ação" valor={detalhe.acao} />
                <Campo label="Nível" valor={detalhe.nivel} />
                <Campo label="Recurso" valor={detalhe.recurso ?? "—"} />
                <Campo label="Recurso ID" valor={detalhe.recurso_id ?? "—"} />
              </div>
              {detalhe.user_agent && (
                <Campo label="Navegador" valor={detalhe.user_agent} />
              )}
              <div>
                <p className="text-muted-foreground text-xs mb-1">Detalhes</p>
                <pre className="bg-muted rounded-lg p-3 text-xs overflow-x-auto whitespace-pre-wrap break-all">
                  {detalhe.detalhes ? JSON.stringify(detalhe.detalhes, null, 2) : "—"}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Campo = ({ label, valor }: { label: string; valor: string }) => (
  <div>
    <p className="text-muted-foreground text-xs">{label}</p>
    <p className="text-foreground break-all">{valor}</p>
  </div>
);

export default Logs;
