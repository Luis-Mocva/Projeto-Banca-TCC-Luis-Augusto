import { useCallback, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import Select from '../components/Select'
import { bancaAtiva, formatarHorario, modalidades, statusBanca } from '../models/agendamento'
import type { HorarioBanca } from '../models/agendamento'
import { horariosDoDia, intervalosLivres } from '../models/disponibilidade'
import { carregarSolicitacoes, solicitarBanca } from '../services/fluxoBanca'
import { mensagemErro } from '../services/mensagemErro'
import type { Sessao } from './Area'
import FormularioHorario from './FormularioHorario'
import { useConsulta } from './useConsulta'

type Dados = Awaited<ReturnType<typeof carregarSolicitacoes>>
const papeis = [
  ['PRESIDENTE', 'Presidente'], ['AVALIADOR', 'Primeiro avaliador'],
  ['AVALIADOR', 'Segundo avaliador'], ['SUPLENTE', 'Suplente'],
] as const

interface FormularioSolicitacaoProps {
  usuarioId: number
  trabalho: Dados['trabalhos'][number]
  salas: Dados['salas']
  professores: Dados['professores']
  agenda: Dados['agenda']
  concluir: () => void
}

function FormularioSolicitacao({ usuarioId, trabalho, salas, professores, agenda, concluir }: FormularioSolicitacaoProps) {
  const [arquivo, setArquivo] = useState(String(trabalho.arquivos[0]?.id ?? ''))
  const [membros, setMembros] = useState<string[]>([String(trabalho.tcc.orientadorId), '', '', ''])
  const [erro, setErro] = useState('')
  const [erroMembros, setErroMembros] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const opcoes = [{ value: '', label: 'Selecione', disabled: true }, ...professores]
  const listaValida = membros.every((id) => professores.some(({ value }) => String(value) === id)) && new Set(membros).size === membros.length

  function horarios(dia: string, duracao: number, salaId?: number) {
    if (!dia || !listaValida) return []
    return horariosDoDia(intervalosLivres(membros.map(Number), agenda.disponibilidades, agenda.bancas, agenda.membros, salaId), dia, duracao)
  }

  async function salvar(horario: HorarioBanca) {
    setErro('')
    setErroMembros(!listaValida)
    if (!listaValida) return
    setOcupado(true)
    try {
      await solicitarBanca(usuarioId, {
        tccId: trabalho.tcc.id, arquivoAvaliadoId: Number(arquivo), horario,
        membros: papeis.map(([papel], indice) => ({ papel, professorId: Number(membros[indice]) })),
      })
      concluir()
    } catch (falha) {
      setErro(mensagemErro(falha))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Card title="Dados da banca">
      {erro && <Alert variant="danger">{erro}</Alert>}
      <FormularioHorario salas={salas} ocupado={ocupado} acao="Enviar solicitação" salvar={salvar} horarios={horarios}>
        <Select label="PDF avaliado" name="arquivo" value={arquivo} onChange={setArquivo} options={trabalho.arquivos.map(({ id, versao, nomeOriginal }) => ({
          value: id, label: `Versão ${versao} · ${nomeOriginal}`,
        }))} />
        <div className="row g-3">
          {papeis.map(([, label], indice) => (
            <div className="col-md-6" key={label}>
              <Select label={label} name={`membro-${indice}`} value={membros[indice]} options={opcoes} required
                onChange={(valor) => setMembros((lista) => lista.map((id, posicao) => posicao === indice ? valor : id))}
                error={erroMembros ? 'Escolha um professor diferente para cada papel.' : undefined} />
            </div>
          ))}
        </div>
      </FormularioHorario>
    </Card>
  )
}

export default function SolicitarBanca() {
  const { id } = useOutletContext<Sessao>()
  const consultar = useCallback(() => carregarSolicitacoes(id), [id])
  const { dados, erro, carregando, recarregar } = useConsulta(consultar)
  const [tccId, setTccId] = useState('')
  const [sucesso, setSucesso] = useState(false)
  const aptos = dados?.trabalhos.filter(({ tcc, bancas, arquivos }) => tcc.status === 'APTO_BANCA' && arquivos.length && !bancas.some(bancaAtiva)) ?? []
  const selecionado = aptos.find(({ tcc }) => String(tcc.id) === tccId) ?? aptos[0]
  const bancas = dados?.trabalhos.flatMap(({ tcc, bancas }) => bancas.map((banca) => ({ tcc, banca }))) ?? []

  return (
    <div className="d-grid gap-3">
      <h1 className="h3 mb-0">Solicitar agendamento de banca</h1>
      {carregando && <p role="status">Carregando TCCs e solicitações…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button variant="outline-danger" onClick={recarregar}>Tentar novamente</Button></Alert>}
      {sucesso && <Alert variant="success" onClose={() => setSucesso(false)}>Solicitação de banca enviada à coordenação.</Alert>}
      {dados && !selecionado && (
        <Alert>Para solicitar uma banca, seu TCC precisa estar apto, ter PDF pré-banca aprovado e não ter uma banca ativa. <Link to="/aluno/pdfs">Consultar versões</Link></Alert>
      )}
      {dados && selecionado && (
        <>
          <Select label="TCC" name="tcc" value={selecionado.tcc.id} onChange={setTccId}
            options={aptos.map(({ tcc }) => ({ value: tcc.id, label: tcc.titulo }))} />
          {dados.professores.length < 4
            ? <Alert variant="warning">São necessários quatro professores disponíveis para compor a banca.</Alert>
            : <FormularioSolicitacao key={selecionado.tcc.id} usuarioId={id} trabalho={selecionado} salas={dados.salas}
                professores={dados.professores} agenda={dados.agenda} concluir={() => { setSucesso(true); recarregar() }} />}
        </>
      )}
      {bancas.length > 0 && (
        <Card title="Minhas bancas">
          <ul className="list-group list-group-flush">
            {bancas.map(({ tcc, banca }) => (
              <li className="list-group-item px-0" key={banca.id}>
                <strong>{tcc.titulo}</strong> <Badge>{statusBanca[banca.status]}</Badge>
                <div>{formatarHorario(banca.dataHoraInicio)} · {modalidades[banca.modalidade]}
                  {banca.salaId && ` · ${dados?.salas.find(({ id }) => id === banca.salaId)?.nome ?? 'Sala indisponível'}`}
                  {banca.linkRemoto && <> · <a href={banca.linkRemoto} target="_blank" rel="noreferrer">Acessar reunião</a></>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
