import { useCallback } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import type { MenuItem } from '../components/MenuLinks'
import type { PerfilUsuario, Usuario } from '../models/Usuario'
import { rotaPerfil } from '../rotas'
import { listarNotificacoes } from '../services/fluxoNotificacao'
import { useConsulta } from './useConsulta'

const nomesPerfil: Record<PerfilUsuario, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  COORDENADOR: 'Coordenador',
}

const menus: Record<PerfilUsuario, MenuItem[]> = {
  ALUNO: [
    { to: '/aluno', label: 'Início', end: true },
    { to: '/aluno/tcc', label: 'Cadastrar TCC' },
    { to: '/aluno/pdfs', label: 'Envio de PDF' },
    { to: '/aluno/bancas', label: 'Solicitar banca' },
    { to: '/aluno/resultados', label: 'Resultados de banca' },
  ],
  PROFESSOR: [
    { to: '/professor', label: 'Início', end: true },
    { to: '/professor/pdfs', label: 'Revisão de PDFs' },
    { to: '/professor/avaliacoes', label: 'Avaliações de bancas' },
    { to: '/professor/disponibilidade', label: 'Disponibilidade' },
  ],
  COORDENADOR: [
    { to: '/coordenador', label: 'Início', end: true },
    { to: '/coordenador/salas', label: 'Salas' },
    { to: '/coordenador/periodos', label: 'Períodos letivos' },
    { to: '/coordenador/professores', label: 'Professores' },
    { to: '/coordenador/bancas', label: 'Agenda de bancas' },
  ],
}

export type Sessao = Pick<Usuario, 'id' | 'nome' | 'perfil'>

export interface ContextoArea extends Sessao {
  caixaEntrada: ReturnType<typeof useConsulta<Awaited<ReturnType<typeof listarNotificacoes>>>>
}

interface AreaProps {
  perfil: PerfilUsuario
  usuario: Sessao | null
  sair: () => void
}

export default function Area({ perfil, usuario, sair }: AreaProps) {
  if (!usuario) return <Navigate to="/login" replace />
  if (usuario.perfil !== perfil) return <Navigate to={rotaPerfil[usuario.perfil]} replace />
  return <LayoutArea usuario={usuario} sair={sair} />
}

function LayoutArea({ usuario, sair }: { usuario: Sessao; sair: () => void }) {
  const { perfil, id } = usuario
  const { pathname } = useLocation()
  const consultar = useCallback(() => listarNotificacoes(id), [id])
  const caixaEntrada = useConsulta(consultar, pathname)
  const naoLidas = caixaEntrada.dados?.filter(({ lida }) => !lida).length ?? 0
  const contexto: ContextoArea = { ...usuario, caixaEntrada }
  return (
    <div className="min-vh-100 d-flex flex-column bg-body-tertiary">
      <div className="d-print-none">
        <Navbar actions={(
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Link to={`${rotaPerfil[perfil]}/notificacoes`} className="btn btn-outline-primary btn-sm">
              Notificações {naoLidas > 0 && <Badge variant="primary">{naoLidas}<span className="visually-hidden"> não lidas</span></Badge>}
            </Link>
            <span>{usuario.nome}</span>
            <Button variant="outline-secondary" size="sm" onClick={sair}>Sair</Button>
          </div>
        )} />
      </div>
      <div className="row g-0 flex-grow-1">
        <div className="col-md-3 col-lg-2 d-print-none">
          <Sidebar heading={nomesPerfil[perfil]} items={menus[perfil]} />
        </div>
        <main className="area-conteudo col-md-9 col-lg-10 p-3 p-lg-4">
          <Outlet context={contexto} />
        </main>
      </div>
    </div>
  )
}
