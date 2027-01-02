import { useState } from 'react';
import { BarChart3, Package, UserCheck, Users } from 'lucide-react';
import { AdminEquipment } from './AdminEquipment';
import { AdminInstallers } from './AdminInstallers';
import { AdminReports } from './AdminReports';
import { AdminUsers } from './AdminUsers';

type AdminTab = 'equipamentos' | 'instaladores' | 'usuarios' | 'relatorio';

export function AdminDashboard() {
  const [tab, setTab] = useState<AdminTab>('equipamentos');

  return (
    <div className="mx-auto w-full max-w-6xl">
      {/* Navegação por abas */}
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('equipamentos')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'equipamentos'
              ? 'border-[#FFA000] text-[#062044]'
              : 'border-transparent text-slate-500 hover:text-[#062044]'
          }`}
        >
          <Package className="h-4 w-4" />
          Equipamentos
        </button>

        <button
          type="button"
          onClick={() => setTab('instaladores')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'instaladores'
              ? 'border-[#FFA000] text-[#062044]'
              : 'border-transparent text-slate-500 hover:text-[#062044]'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          Aprovar Instaladores
        </button>

        <button
          type="button"
          onClick={() => setTab('usuarios')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'usuarios'
              ? 'border-[#FFA000] text-[#062044]'
              : 'border-transparent text-slate-500 hover:text-[#062044]'
          }`}
        >
          <Users className="h-4 w-4" />
          Usuários e Planos
        </button>

        <button
          type="button"
          onClick={() => setTab('relatorio')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'relatorio'
              ? 'border-[#FFA000] text-[#062044]'
              : 'border-transparent text-slate-500 hover:text-[#062044]'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Relatório
        </button>
      </div>

      {tab === 'equipamentos' && <AdminEquipment />}
      {tab === 'instaladores' && <AdminInstallers />}
      {tab === 'usuarios' && <AdminUsers />}
      {tab === 'relatorio' && <AdminReports />}
    </div>
  );
}
