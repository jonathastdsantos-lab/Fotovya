import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BatteryCharging,
  Calendar,
  Eye,
  FolderOpen,
  Loader2,
  MapPin,
  Plus,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react';
import { deleteSolarProject, listUserProjects } from '../services/solarService';

export type SavedSystemType = 'on_grid' | 'off_grid' | 'hibrido';

export interface SavedProject {
  id: string;
  title: string;
  system_type: SavedSystemType;
  state: string;
  city: string | null;
  hsp_used: number;
  phase: string | null;
  voltage: number | null;
  roof_type: string | null;
  monthly_kwh: number | null;
  daily_wh: number | null;
  autonomy_days: number | null;
  battery_voltage: number | null;
  battery_type: string | null;
  recommended_kwp: number | null;
  estimated_cost: number | null;
  status: string;
  created_at: string;
  project_loads?: Array<{
    id?: string;
    appliance_name: string;
    qty: number;
    watts: number;
    hours_per_day: number;
    surge_factor?: number;
    simultaneous?: boolean;
  }>;
  project_items?: Array<{
    id?: string;
    equipment_id?: string | null;
    item_label: string;
    qty: number;
    unit_price: number;
    notes?: string | null;
  }>;
}

interface MyProjectsProps {
  onOpenProject: (project: SavedProject) => void;
  onNewProject: () => void;
}

type FilterType = 'todos' | SavedSystemType;

const SYSTEM_META: Record<
  SavedSystemType,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  on_grid: {
    label: 'On-Grid',
    badgeClass: 'bg-blue-100 text-blue-800',
    icon: <Sun className="h-3.5 w-3.5" />,
  },
  off_grid: {
    label: 'Off-Grid',
    badgeClass: 'bg-amber-100 text-amber-800',
    icon: <BatteryCharging className="h-3.5 w-3.5" />,
  },
  hibrido: {
    label: 'Híbrido',
    badgeClass: 'bg-emerald-100 text-emerald-700',
    icon: <Zap className="h-3.5 w-3.5" />,
  },
};

export function MyProjects({ onOpenProject, onNewProject }: MyProjectsProps) {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('todos');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listUserProjects();
      setProjects(data as SavedProject[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar seus projetos.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleDelete = async (project: SavedProject) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir o projeto "${project.title}"? Essa ação não pode ser desfeita.`
    );
    if (!confirmed) return;

    setDeletingId(project.id);
    setError(null);
    try {
      await deleteSolarProject(project.id);
      setProjects((prev) => prev.filter((item) => item.id !== project.id));
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir o projeto.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProjects =
    filter === 'todos'
      ? projects
      : projects.filter((p) => p.system_type === filter);

  const formatCurrency = (value: number | null) => {
    if (value == null || value === 0) return 'Sob consulta';
    return Number(value).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  return (
    <section className="mx-auto w-full max-w-6xl">
      {/* Cabeçalho */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-fotovya-navy">Meus Projetos</h1>
          <p className="mt-1 text-sm text-slate-500">
            Consulte, compare ou exclua os dimensionamentos salvos na sua conta.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-fotovya-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-fotovya-blue"
        >
          <Plus className="h-4 w-4 text-amber-400" />
          Novo Projeto Solar
        </button>
      </div>

      {/* Filtros por tipo */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { key: 'todos', label: 'Todos' },
            { key: 'on_grid', label: 'On-Grid' },
            { key: 'off_grid', label: 'Off-Grid' },
            { key: 'hibrido', label: 'Híbrido' },
          ] as Array<{ key: FilterType; label: string }>
        ).map((tab) => {
          const isActive = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-fotovya-navy text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Erro */}
      {error && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchProjects}
            className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-200"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mb-3 h-7 w-7 animate-spin text-fotovya-blue" />
          <p className="text-sm font-medium">Carregando seus projetos...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400 shadow-sm ring-1 ring-slate-200">
            <FolderOpen className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800">
            Nenhum projeto encontrado
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {filter === 'todos'
              ? 'Você ainda não salvou nenhum dimensionamento. Crie o primeiro agora mesmo.'
              : 'Não há projetos salvos nessa categoria. Tente mudar o filtro ou criar um novo.'}
          </p>
          <button
            type="button"
            onClick={onNewProject}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-fotovya-navy transition hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            Criar projeto
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => {
            const meta = SYSTEM_META[project.system_type] ?? SYSTEM_META.on_grid;
            const isDeleting = deletingId === project.id;

            return (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                    >
                      {meta.icon}
                      {meta.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(project.created_at)}
                    </span>
                  </div>

                  <h2 className="line-clamp-1 text-lg font-bold text-fotovya-navy">
                    {project.title}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {project.city
                      ? `${project.city} - ${project.state}`
                      : project.state}
                    <span className="mx-1">•</span>
                    HSP {project.hsp_used} h/dia
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                    <div>
                      <span className="block text-xs text-slate-500">
                        {project.system_type === 'off_grid'
                          ? 'Consumo diário'
                          : 'Potência'}
                      </span>
                      <strong className="font-semibold text-slate-900">
                        {project.system_type === 'off_grid'
                          ? `${project.daily_wh ?? 0} Wh`
                          : `${project.recommended_kwp ?? 0} kWp`}
                      </strong>
                    </div>

                    <div>
                      <span className="block text-xs text-slate-500">
                        Custo estimado
                      </span>
                      <strong className="font-semibold text-slate-900">
                        {formatCurrency(project.estimated_cost)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProject(project)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-fotovya-navy px-3 py-2 text-sm font-medium text-white transition hover:bg-fotovya-blue"
                  >
                    <Eye className="h-4 w-4" />
                    Abrir projeto
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(project)}
                    disabled={isDeleting}
                    title="Excluir projeto"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
