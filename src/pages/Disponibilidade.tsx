import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import Table from '../components/Table'
import type { TableColumn } from '../components/Table'
import { formatarHorario, inicioEmMs } from '../models/agendamento'
import type { DisponibilidadeProfessor } from '../models/DisponibilidadeProfessor'
import { cadastrarDisponibilidade, excluirDisponibilidade, listarDisponibilidade } from '../services/fluxoDisponibilidade'
import { mensagemErro } from '../services/mensagemErro'
import type { Sessao } from './Area'
import { useConsulta } from './useConsulta'

const colunas: TableColumn<DisponibilidadeProfessor>[] = [
  { key: 'inicio', header: 'Início', render: (intervalo) => formatarHorario(intervalo.inicio) },
  { key: 'fim', header: 'Fim', render: (intervalo) => formatarHorario(intervalo.fim) },
]

export default function Disponibilidade() {
  const { id } = useOutletContext<Sessao>()
  const consultar = useCallback(() => listarDisponibilidade(id), [id])
  const { dados, carregando, erro, recarregar } = useConsulta(consultar)
  const [inicio, setInicio] = useState('')
  const [fim, setFim] = useState('')
  const [tentou, setTentou] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState('')
  const [sucesso, setSucesso] = useState('')
  const inicioValido = Number.isFinite(inicioEmMs(inicio))
  const fimValido = inicioEmMs(fim) > inicioEmMs(inicio)

  async function executar(operacao: () => Promise<unknown>, mensagem: string) {
    if (ocupado) return
    setOcupado(true)
    setFalha('')
    setSucesso('')
    try {
      await operacao()
      setSucesso(mensagem)
      recarregar()
    } catch (erro) {
      setFalha(mensagemErro(erro))
    } finally {
      setOcupado(false)
    }
  }

  function cadastrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setTentou(true)
    if (!inicioValido || !fimValido) return
    void executar(async () => {
      await cadastrarDisponibilidade(id, inicio, fim)
      setInicio('')
      setFim('')
      setTentou(false)
    }, 'Disponibilidade cadastrada.')
  }

  return (
    <div className="d-grid gap-3">
      <h1 className="h3 mb-0">Disponibilidade para bancas</h1>
      {sucesso && <Alert variant="success">{sucesso}</Alert>}
      {falha && <Alert variant="danger">{falha}</Alert>}
      {carregando && <p role="status">Carregando intervalos…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button onClick={recarregar}>Tentar novamente</Button></Alert>}
      {dados && <>
        <Card title="Novo intervalo">
          <form noValidate onSubmit={cadastrar}>
            <fieldset disabled={ocupado} className="row g-3 align-items-end">
              <div className="col-md"><Input label="Início" name="inicio" type="datetime-local" value={inicio} onChange={setInicio} required
                error={tentou && !inicioValido ? 'Informe a data e a hora iniciais.' : undefined} /></div>
              <div className="col-md"><Input label="Fim" name="fim" type="datetime-local" value={fim} onChange={setFim} required
                error={tentou && !fimValido ? 'O fim precisa ser posterior ao início.' : undefined} /></div>
              <div className="col-md-auto"><Button type="submit">Adicionar intervalo</Button></div>
            </fieldset>
          </form>
        </Card>
        <Card title="Meus intervalos">
          <Table caption="Meus intervalos" columns={colunas} data={dados} emptyMessage="Nenhum intervalo cadastrado."
            renderActions={({ id: intervaloId }) => <Button variant="outline-danger" size="sm" disabled={ocupado}
              onClick={() => executar(() => excluirDisponibilidade(id, intervaloId), 'Disponibilidade removida.')}>Remover</Button>} />
        </Card>
      </>}
    </div>
  )
}
