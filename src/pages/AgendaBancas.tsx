import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import Modal from '../components/Modal'
import Select from '../components/Select'
import Table from '../components/Table'
import type { TableColumn } from '../components/Table'
import { bancaAtiva, formatarHorario, inicioEmMs, modalidades, statusBanca } from '../models/agendamento'
import type { HorarioBanca } from '../models/agendamento'
import type { Banca } from '../models/Banca'
import type { PapelMembro } from '../models/MembroBanca'
import { carregarAgenda, mudarStatusBanca, reagendarBanca } from '../services/fluxoBanca'
import { mensagemErro } from '../services/mensagemErro'
import type { Sessao } from './Area'
import FormularioHorario from './FormularioHorario'
import { useConsulta } from './useConsulta'

const papeis: Record<PapelMembro, string> = {
  PRESIDENTE: 'Presidente', AVALIADOR: 'Avaliador', SUPLENTE: 'Suplente',
}

type Acao = 'detalhes' | 'confirmar' | 'cancelar' | 'reagendar'
const titulos: Record<Acao, string> = {
  detalhes: 'Detalhes da banca', confirmar: 'Confirmar banca', cancelar: 'Cancelar banca', reagendar: 'Reagendar banca',
}

export default function AgendaBancas() {
  const { id } = useOutletContext<Sessao>()
  const { dados, erro, carregando, recarregar } = useConsulta(carregarAgenda)
  const [filtro, setFiltro] = useState('')
  const [dialogo, setDialogo] = useState<{ banca: Banca; acao: Acao }>()
  const [ocupado, setOcupado] = useState(false)
  const [erroAcao, setErroAcao] = useState('')
  const [sucesso, setSucesso] = useState('')

  const tccs = new Map(dados?.tccs.map((tcc) => [tcc.id, tcc]))
  const salas = new Map(dados?.salas.map(({ id, nome }) => [id, nome]))
  const professores = new Map(dados?.professores.map(({ value, label }) => [value, label]))
  const selecionada = dialogo?.banca
  const arquivo = dados?.arquivos.find(({ id }) => id === selecionada?.arquivoAvaliadoId)
  const membros = dados?.membros.filter(({ bancaId }) => bancaId === selecionada?.id) ?? []
  const bancas = (dados?.bancas ?? []).filter(({ status }) => !filtro || status === filtro)
    .sort((a, b) => inicioEmMs(a.dataHoraInicio) - inicioEmMs(b.dataHoraInicio))

  const colunas: TableColumn<Banca>[] = [
    { key: 'tcc', header: 'TCC', render: (banca) => tccs.get(banca.tccId)?.titulo ?? `TCC #${banca.tccId}` },
    { key: 'inicio', header: 'Data e hora', render: (banca) => formatarHorario(banca.dataHoraInicio) },
    { key: 'duracao', header: 'Duração', render: (banca) => `${banca.duracaoMinutos} min` },
    { key: 'modalidade', header: 'Modalidade', render: (banca) => modalidades[banca.modalidade] },
    { key: 'sala', header: 'Sala', render: (banca) => banca.salaId ? salas.get(banca.salaId) ?? 'Sala indisponível' : '—' },
    { key: 'status', header: 'Status', render: (banca) => (
      <Badge variant={banca.status === 'CONFIRMADA' ? 'success' : banca.status === 'SOLICITADA' ? 'warning' : 'secondary'}>
        {statusBanca[banca.status]}
      </Badge>
    ) },
  ]

  function abrir(banca: Banca, acao: Acao) {
    setErroAcao('')
    setSucesso('')
    setDialogo({ banca, acao })
  }

  function fechar() { if (!ocupado) setDialogo(undefined) }

  async function executar(operacao: () => Promise<void>, mensagem: string) {
    if (ocupado) return
    setOcupado(true)
    setErroAcao('')
    try {
      await operacao()
      setDialogo(undefined)
      setSucesso(mensagem)
      recarregar()
    } catch (falha) {
      setErroAcao(mensagemErro(falha))
    } finally {
      setOcupado(false)
    }
  }

  async function mudarStatus() {
    if (!dialogo) return
    const confirmar = dialogo.acao === 'confirmar'
    await executar(
      () => mudarStatusBanca(id, dialogo.banca.id, confirmar ? 'CONFIRMADA' : 'CANCELADA'),
      confirmar ? 'Banca confirmada.' : 'Banca cancelada.',
    )
  }

  return (
    <div className="d-grid gap-3">
      <h1 className="h3 mb-0">Agenda de bancas</h1>
      <div className="col-md-4">
        <Select label="Filtrar por status" name="status" value={filtro} onChange={setFiltro}
          options={[{ value: '', label: 'Todos os status' }, ...Object.entries(statusBanca).map(([value, label]) => ({ value, label }))]} />
      </div>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {carregando && <p role="status">Carregando agenda…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button variant="outline-danger" onClick={recarregar}>Tentar novamente</Button></Alert>}
      {dados && (
        <Card>
          <Table caption="Agenda de bancas" columns={colunas} data={bancas} emptyMessage="Nenhuma banca com este filtro."
            renderActions={(banca) => {
              const statusTcc = tccs.get(banca.tccId)?.status
              const confirmar = banca.status === 'SOLICITADA' || banca.status === 'REAGENDADA' ||
                (banca.status === 'CONFIRMADA' && statusTcc === 'APTO_BANCA')
              const cancelar = bancaAtiva(banca) || (banca.status === 'CANCELADA' && statusTcc === 'AGENDADO' &&
                !dados.bancas.some((outra) => outra.tccId === banca.tccId && bancaAtiva(outra)))
              return (
                <div className="d-flex flex-wrap gap-2">
                  <Button size="sm" variant="outline-secondary" onClick={() => abrir(banca, 'detalhes')}>Detalhes</Button>
                  {confirmar && <Button size="sm" variant="outline-success" onClick={() => abrir(banca, 'confirmar')}>Confirmar</Button>}
                  {bancaAtiva(banca) && <Button size="sm" variant="outline-primary" onClick={() => abrir(banca, 'reagendar')}>Reagendar</Button>}
                  {cancelar && <Button size="sm" variant="outline-danger" onClick={() => abrir(banca, 'cancelar')}>Cancelar banca</Button>}
                </div>
              )
            }}
          />
        </Card>
      )}
      <Modal show={Boolean(dialogo)} title={dialogo && titulos[dialogo.acao]} onClose={fechar}>
        {dialogo && selecionada && <>
          <p><strong>{tccs.get(selecionada.tccId)?.titulo}</strong></p>
          {erroAcao && <Alert variant="danger">{erroAcao}</Alert>}
          {dialogo.acao === 'detalhes' && (
            <>
              <p>PDF avaliado: {arquivo ? `Versão ${arquivo.versao} · ${arquivo.nomeOriginal}` : 'Indisponível'}</p>
              <p>{formatarHorario(selecionada.dataHoraInicio)} · {modalidades[selecionada.modalidade]}</p>
              {selecionada.linkRemoto && <p><a href={selecionada.linkRemoto} target="_blank" rel="noreferrer">Acessar reunião</a></p>}
              {selecionada.resultado && <p><Link to={`/coordenador/atas/${selecionada.id}`}>Ver ata</Link></p>}
              <ul className="mb-0">{membros.map((membro) => (
                <li key={membro.id}>{papeis[membro.papel]}: {professores.get(membro.professorId) ?? `Professor #${membro.professorId}`}</li>
              ))}</ul>
            </>
          )}
          {dialogo.acao === 'reagendar' && (
            <FormularioHorario inicial={selecionada} salas={dados?.salas ?? []} ocupado={ocupado} acao="Salvar reagendamento" cancelar={fechar}
              salvar={(horario: HorarioBanca) => executar(() => reagendarBanca(id, selecionada.id, horario), 'Banca reagendada.')} />
          )}
          {(dialogo.acao === 'confirmar' || dialogo.acao === 'cancelar') && (
            <>
              <p>{dialogo.acao === 'confirmar' ? 'Confirma este agendamento?' : 'Confirma o cancelamento desta banca?'}</p>
              <div className="d-flex gap-2">
                <Button variant="outline-secondary" onClick={fechar} disabled={ocupado}>Voltar</Button>
                <Button variant={dialogo.acao === 'cancelar' ? 'danger' : 'success'} onClick={mudarStatus} disabled={ocupado}>
                  {ocupado ? 'Salvando…' : dialogo.acao === 'confirmar' ? 'Confirmar agendamento' : 'Confirmar cancelamento'}
                </Button>
              </div>
            </>
          )}
        </>}
      </Modal>
    </div>
  )
}
