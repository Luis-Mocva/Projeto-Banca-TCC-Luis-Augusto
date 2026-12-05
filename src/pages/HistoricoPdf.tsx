import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import FileInput from '../components/FileInput'
import Modal from '../components/Modal'
import Select from '../components/Select'
import Table from '../components/Table'
import type { TableColumn } from '../components/Table'
import TextArea from '../components/TextArea'
import type { ArquivoTcc, StatusArquivo, TipoArquivo } from '../models/ArquivoTcc'
import type { Tcc } from '../models/Tcc'
import { deveHabilitarBanca, listarVersoes, registrarPdf, revisarPdf } from '../services/fluxoTcc'
import { mensagemErro } from '../services/mensagemErro'
import { useConsulta } from './useConsulta'

const tipos: Record<TipoArquivo, string> = {
  PRE_BANCA: 'Pré-banca',
  VERSAO_CORRIGIDA: 'Versão corrigida',
  VERSAO_FINAL: 'Versão final',
}

const pareceres: Record<StatusArquivo, { rotulo: string; cor: 'warning' | 'success' | 'danger' | 'primary' }> = {
  PENDENTE: { rotulo: 'Pendente', cor: 'warning' },
  APROVADO_ORIENTADOR: { rotulo: 'Aprovado pelo orientador', cor: 'success' },
  REJEITADO: { rotulo: 'Rejeitado', cor: 'danger' },
  PUBLICADO: { rotulo: 'Publicado', cor: 'primary' },
}

const statusTcc: Record<Tcc['status'], string> = {
  EM_ANDAMENTO: 'Em andamento',
  APTO_BANCA: 'Apto para banca',
  AGENDADO: 'Agendado',
  APROVADO: 'Aprovado',
  APROVADO_COM_RESSALVAS: 'Aprovado com ressalvas',
  REPROVADO: 'Reprovado',
  CONCLUIDO: 'Concluído',
}

const formatarData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const formatarTamanho = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

const colunas: TableColumn<ArquivoTcc>[] = [
  { key: 'versao', header: 'Versão', render: (item) => item.versao },
  { key: 'tipo', header: 'Tipo', render: (item) => tipos[item.tipo] },
  { key: 'arquivo', header: 'Arquivo', render: (item) => item.nomeOriginal },
  { key: 'tamanho', header: 'Tamanho', render: (item) => `${formatarTamanho.format(item.tamanhoBytes / 1024)} KB` },
  { key: 'data', header: 'Enviado em', render: (item) => formatarData.format(new Date(item.enviadoEm)) },
  { key: 'status', header: 'Status', render: (item) => <Badge variant={pareceres[item.status].cor}>{pareceres[item.status].rotulo}</Badge> },
  { key: 'observacao', header: 'Observação', render: (item) => item.observacao || '—' },
]

interface HistoricoPdfProps {
  tcc: Tcc
  usuarioId: number
  modo: 'aluno' | 'orientador' | 'consulta'
}

export default function HistoricoPdf({ tcc, usuarioId, modo }: HistoricoPdfProps) {
  const [trabalho, setTrabalho] = useState(tcc)
  const consultar = useCallback(() => listarVersoes(tcc.id), [tcc.id])
  const { dados: versoes, erro, carregando, recarregar } = useConsulta(consultar)
  const [tipo, setTipo] = useState<TipoArquivo>('PRE_BANCA')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [selecao, setSelecao] = useState(0)
  const [erroArquivo, setErroArquivo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; variante: 'success' | 'warning' }>()
  const [parecer, setParecer] = useState<{ arquivo: ArquivoTcc; status: 'APROVADO_ORIENTADOR' | 'REJEITADO' }>()
  const [observacao, setObservacao] = useState('')
  const [erroParecer, setErroParecer] = useState('')

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (ocupado) return
    setAviso(undefined)
    setErroArquivo('')
    if (!arquivo) {
      setErroArquivo('Selecione um arquivo PDF.')
      return
    }
    setOcupado(true)
    try {
      const versao = await registrarPdf(usuarioId, tcc.id, tipo, arquivo)
      setAviso({ texto: `Versão ${versao.versao} registrada para revisão.`, variante: 'success' })
      setArquivo(null)
      setSelecao((valor) => valor + 1)
      recarregar()
    } catch (erro) {
      setErroArquivo(mensagemErro(erro))
    } finally {
      setOcupado(false)
    }
  }

  function abrirParecer(item: ArquivoTcc, status: 'APROVADO_ORIENTADOR' | 'REJEITADO') {
    setParecer({ arquivo: item, status })
    setObservacao(item.observacao ?? '')
    setErroParecer('')
    setAviso(undefined)
  }

  async function salvarParecer() {
    if (!parecer || ocupado) return
    setOcupado(true)
    setErroParecer('')
    try {
      const resultado = await revisarPdf(usuarioId, parecer.arquivo.id, parecer.status, observacao)
      setTrabalho(resultado.tcc)
      setParecer(undefined)
      setAviso({
        texto: resultado.habilitacaoPendente
          ? 'A aprovação foi salva. Use Habilitar banca para atualizar o status do TCC.'
          : resultado.tcc.status === 'APTO_BANCA' && resultado.arquivo.tipo === 'PRE_BANCA' && parecer.status === 'APROVADO_ORIENTADOR'
            ? 'Versão aprovada. O TCC está apto para solicitar banca.'
            : 'Parecer registrado.',
        variante: resultado.habilitacaoPendente ? 'warning' : 'success',
      })
      recarregar()
    } catch (erro) {
      setErroParecer(mensagemErro(erro))
    } finally {
      setOcupado(false)
    }
  }

  const fechouParecer = () => { if (!ocupado) setParecer(undefined) }
  const regularizar = parecer ? deveHabilitarBanca(trabalho, parecer.arquivo) : false

  return (
    <div className="d-grid gap-3 mt-3">
      <div className="d-flex align-items-center flex-wrap gap-2">
        <h2 className="h5 mb-0">{trabalho.titulo}</h2>
        <Badge variant={trabalho.status === 'APTO_BANCA' ? 'success' : 'secondary'}>{statusTcc[trabalho.status]}</Badge>
      </div>
      {aviso && <Alert variant={aviso.variante} onClose={() => setAviso(undefined)}>{aviso.texto}</Alert>}
      {modo === 'aluno' && (
        <Card title="Nova versão">
          <p className="text-body-secondary">Selecione um PDF de até 20 MB. O sistema registra os dados do arquivo.</p>
          <form onSubmit={enviar} noValidate>
            <fieldset className="d-grid gap-3" disabled={ocupado}>
              <Select label="Tipo de versão" name="tipo" value={tipo} options={Object.entries(tipos).map(([value, label]) => ({ value, label }))}
                onChange={(valor) => { if (valor === 'PRE_BANCA' || valor === 'VERSAO_CORRIGIDA' || valor === 'VERSAO_FINAL') setTipo(valor) }} />
              <FileInput key={selecao} label="Arquivo PDF" name="arquivo" accept="application/pdf" required
                onChange={(file) => { setArquivo(file); setErroArquivo('') }} error={erroArquivo || undefined} />
              <div><Button type="submit">{ocupado ? 'Registrando…' : 'Registrar versão'}</Button></div>
            </fieldset>
          </form>
        </Card>
      )}
      <Card title="Histórico de versões">
        {carregando && <p className="mb-0" role="status">Carregando versões…</p>}
        {erro && <Alert variant="danger"><p>{erro}</p><Button variant="outline-danger" onClick={recarregar}>Tentar novamente</Button></Alert>}
        {versoes && <Table
          caption="Histórico de versões"
          columns={colunas}
          data={versoes}
          emptyMessage="Nenhum PDF registrado."
          renderActions={modo === 'orientador' ? (item) => {
            if (item.status === 'PENDENTE') return (
              <div className="d-flex gap-2">
                <Button size="sm" variant="outline-success" onClick={() => abrirParecer(item, 'APROVADO_ORIENTADOR')}>Aprovar</Button>
                <Button size="sm" variant="outline-danger" onClick={() => abrirParecer(item, 'REJEITADO')}>Rejeitar</Button>
              </div>
            )
            if (deveHabilitarBanca(trabalho, item)) return (
              <Button size="sm" onClick={() => abrirParecer(item, 'APROVADO_ORIENTADOR')}>Habilitar banca</Button>
            )
            return '—'
          } : undefined}
        />}
      </Card>
      {modo === 'orientador' && (
        <Modal show={Boolean(parecer)} onClose={fechouParecer}
          title={regularizar ? 'Habilitar banca' : parecer?.status === 'REJEITADO' ? 'Rejeitar versão' : 'Aprovar versão'}
          footer={(
            <>
              <Button variant="outline-secondary" disabled={ocupado} onClick={fechouParecer}>Cancelar</Button>
              <Button disabled={ocupado} variant={parecer?.status === 'REJEITADO' ? 'danger' : 'primary'} onClick={salvarParecer}>{ocupado ? 'Salvando…' : 'Confirmar'}</Button>
            </>
          )}>
          {parecer && <>
            <p>Versão {parecer.arquivo.versao} · {parecer.arquivo.nomeOriginal}</p>
            {erroParecer && <Alert variant="danger">{erroParecer}</Alert>}
            {!regularizar && <TextArea label="Observação (opcional)" name="observacao" value={observacao} onChange={setObservacao} disabled={ocupado} />}
          </>}
        </Modal>
      )}
    </div>
  )
}
