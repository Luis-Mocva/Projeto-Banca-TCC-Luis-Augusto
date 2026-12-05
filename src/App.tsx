import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Area from './pages/Area'
import type { Sessao } from './pages/Area'
import AgendaBancas from './pages/AgendaBancas'
import Ata from './pages/Ata'
import AvaliacaoBanca from './pages/AvaliacaoBanca'
import CadastrarTcc from './pages/CadastrarTcc'
import Disponibilidade from './pages/Disponibilidade'
import Login from './pages/Login'
import Notificacoes from './pages/Notificacoes'
import Painel from './pages/Painel'
import Periodos from './pages/Periodos'
import Professores from './pages/Professores'
import ResultadosBanca from './pages/ResultadosBanca'
import Salas from './pages/Salas'
import SolicitarBanca from './pages/SolicitarBanca'
import VersoesTcc from './pages/VersoesTcc'
import type { Usuario } from './models/Usuario'
import { rotaPerfil } from './rotas'
import { usuarioService } from './services/usuarioService'

const CHAVE_SESSAO = 'bancatcc.usuarioId'

function idDaSessao() {
  const id = Number(sessionStorage.getItem(CHAVE_SESSAO))
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function sessaoDe({ id, nome, perfil }: Usuario): Sessao {
  return { id, nome, perfil }
}

export default function App() {
  const [usuario, setUsuario] = useState<Sessao | null>(null)
  const [carregando, setCarregando] = useState(() => idDaSessao() !== null)

  useEffect(() => {
    const id = idDaSessao()
    if (id === null) return
    let ativo = true
    usuarioService.buscarPorId(id).then((conta) => {
      if (!ativo) return
      if (conta.ativo) setUsuario(sessaoDe(conta))
      else sessionStorage.removeItem(CHAVE_SESSAO)
    }).catch(() => {
      if (ativo) sessionStorage.removeItem(CHAVE_SESSAO)
    }).finally(() => {
      if (ativo) setCarregando(false)
    })
    return () => { ativo = false }
  }, [])

  function entrar(conta: Usuario) {
    sessionStorage.setItem(CHAVE_SESSAO, String(conta.id))
    setUsuario(sessaoDe(conta))
  }

  function sair() {
    sessionStorage.removeItem(CHAVE_SESSAO)
    setUsuario(null)
  }

  if (carregando) return <main className="container py-5" role="status">Verificando sessão…</main>

  const destino = usuario ? rotaPerfil[usuario.perfil] : '/login'
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={usuario ? <Navigate to={destino} replace /> : <Login entrar={entrar} />} />
        <Route path="/aluno" element={<Area perfil="ALUNO" usuario={usuario} sair={sair} />}>
          <Route index element={<Painel />} />
          <Route path="notificacoes" element={<Notificacoes />} />
          <Route path="atas/:bancaId" element={<Ata />} />
          <Route path="tcc" element={<CadastrarTcc />} />
          <Route path="pdfs" element={<VersoesTcc perfil="ALUNO" />} />
          <Route path="bancas" element={<SolicitarBanca />} />
          <Route path="resultados" element={<ResultadosBanca />} />
        </Route>
        <Route path="/professor" element={<Area perfil="PROFESSOR" usuario={usuario} sair={sair} />}>
          <Route index element={<Painel />} />
          <Route path="notificacoes" element={<Notificacoes />} />
          <Route path="atas/:bancaId" element={<Ata />} />
          <Route path="disponibilidade" element={<Disponibilidade />} />
          <Route path="pdfs" element={<VersoesTcc perfil="PROFESSOR" />} />
          <Route path="avaliacoes" element={<AvaliacaoBanca />} />
        </Route>
        <Route path="/coordenador" element={<Area perfil="COORDENADOR" usuario={usuario} sair={sair} />}>
          <Route index element={<Painel />} />
          <Route path="notificacoes" element={<Notificacoes />} />
          <Route path="atas/:bancaId" element={<Ata />} />
          <Route path="salas" element={<Salas />} />
          <Route path="periodos" element={<Periodos />} />
          <Route path="professores" element={<Professores />} />
          <Route path="bancas" element={<AgendaBancas />} />
        </Route>
        <Route path="*" element={<Navigate to={destino} replace />} />
      </Routes>
    </BrowserRouter>
  )
}
