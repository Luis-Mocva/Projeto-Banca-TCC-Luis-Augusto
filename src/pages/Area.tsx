import { Navigate, Outlet } from 'react-router-dom'
import Button from '../components/Button'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import type { MenuItem } from '../components/MenuLinks'
import type { PerfilUsuario, Usuario } from '../models/Usuario'
import { rotaPerfil } from '../rotas'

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

interface AreaProps {
  perfil: PerfilUsuario
  usuario: Sessao | null
  sair: () => void
}

export default function Area({ perfil, usuario, sair }: AreaProps) {
  if (!usuario) return <Navigate to="/login" replace />
  if (usuario.perfil !== perfil) return <Navigate to={rotaPerfil[usuario.perfil]} replace />

  return (
    <div className="min-vh-100 d-flex flex-column bg-body-tertiary">
      <Navbar actions={(
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span>{usuario.nome}</span>
          <Button variant="outline-secondary" size="sm" onClick={sair}>Sair</Button>
        </div>
      )} />
      <div className="row g-0 flex-grow-1">
        <div className="col-md-3 col-lg-2">
          <Sidebar heading={nomesPerfil[perfil]} items={menus[perfil]} />
        </div>
        <main className="col-md-9 col-lg-10 p-3 p-lg-4">
          <Outlet context={usuario} />
        </main>
      </div>
    </div>
  )
}

export function Inicio({ perfil }: { perfil: PerfilUsuario }) {
  return <h1 className="h3">Área {perfil === 'ALUNO' ? 'do aluno' : perfil === 'PROFESSOR' ? 'do professor' : 'da coordenação'}</h1>
}
