import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import Select from '../components/Select'
import TextArea from '../components/TextArea'
import { formatarHorario, statusBanca } from '../models/agendamento'
import { formatarNota, notaValida, rotulosPapel, rotulosResultado } from '../models/resultadoBanca'
import { carregarAvaliacoes, concluirResultado, registrarAvaliacao } from '../services/fluxoAvaliacao'
import { mensagemErro } from '../services/mensagemErro'
import type { Sessao } from './Area'
import { useConsulta } from './useConsulta'

type Participacao = Awaited<ReturnType<typeof carregarAvaliacoes>>[number]

interface FormularioProps {
  usuarioId: number
  participacao: Participacao
  atualizar: (mensagem: string, aviso?: boolean) => void
}

function FormularioAvaliacao({ usuarioId, participacao, atualizar }: FormularioProps) {
  const [nota, setNota] = useState('')
  const [parecer, setParecer] = useState('')
  const [exigeCorrecoes, setExigeCorrecoes] = useState('nao')
  const [validar, setValidar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const notaNumerica = Number(nota)
  const notaPreenchida = nota.trim() !== '' && notaValida(notaNumerica)

  async function registrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (ocupado) return
    setValidar(true)
    if (!notaPreenchida || !parecer.trim()) return
    setOcupado(true)
    setErro('')
    try {
      const { publicado, pendente } = await registrarAvaliacao(usuarioId, participacao.banca.id, {
        nota: notaNumerica, parecer, exigeCorrecoes: exigeCorrecoes === 'sim',
      })
      atualizar(
        pendente ? 'Avaliação registrada. Atualize a publicação do resultado para concluir.'
          : publicado ? 'Avaliação registrada. O resultado da banca está disponível.'
            : 'Avaliação registrada.',
        pendente,
      )
    } catch (falha) {
      setErro(mensagemErro(falha))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Card title="Registrar avaliação">
      {erro && <Alert variant="danger">{erro}</Alert>}
      <form noValidate onSubmit={registrar}>
        <fieldset className="d-grid gap-3" disabled={ocupado}>
          <Input label="Nota (0 a 10)" name="nota" type="number" min={0} max={10} step="0.01" required
            value={nota} onChange={setNota} error={validar && !notaPreenchida ? 'Informe uma nota de 0 a 10 com até duas casas decimais.' : undefined} />
          <TextArea label="Parecer" name="parecer" required value={parecer} onChange={setParecer}
            error={validar && !parecer.trim() ? 'Informe o parecer.' : undefined} />
          <Select label="Exige correções?" name="exigeCorrecoes" value={exigeCorrecoes} onChange={setExigeCorrecoes}
            options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]} />
          <div><Button type="submit">{ocupado ? 'Registrando…' : 'Registrar avaliação'}</Button></div>
        </fieldset>
      </form>
    </Card>
  )
}

export default function AvaliacaoBanca() {
  const { id } = useOutletContext<Sessao>()
  const consultar = useCallback(() => carregarAvaliacoes(id), [id])
  const { dados, erro, carregando, recarregar } = useConsulta(consultar)
  const [bancaId, setBancaId] = useState('')
  const [mensagem, setMensagem] = useState<{ texto: string; aviso?: boolean }>()
  const [erroPublicacao, setErroPublicacao] = useState('')
  const [publicando, setPublicando] = useState(false)
  const selecionada = dados?.find(({ banca }) => String(banca.id) === bancaId) ?? dados?.[0]

  function atualizar(texto: string, aviso?: boolean) {
    setMensagem({ texto, aviso })
    recarregar()
  }

  async function publicar() {
    if (!selecionada || publicando) return
    setPublicando(true)
    setErroPublicacao('')
    try {
      await concluirResultado(id, selecionada.banca.id)
      atualizar('Resultado da banca publicado.')
    } catch (falha) {
      setErroPublicacao(mensagemErro(falha))
    } finally {
      setPublicando(false)
    }
  }

  return (
    <div className="d-grid gap-3">
      <h1 className="h3 mb-0">Avaliações de bancas</h1>
      {mensagem && <Alert variant={mensagem.aviso ? 'warning' : 'success'} onClose={() => setMensagem(undefined)}>{mensagem.texto}</Alert>}
      {erroPublicacao && <Alert variant="danger">{erroPublicacao}</Alert>}
      {carregando && <p role="status">Carregando bancas…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button variant="outline-danger" onClick={recarregar}>Tentar novamente</Button></Alert>}
      {dados?.length === 0 && <Alert>Você ainda não participa de uma banca.</Alert>}
      {selecionada && (
        <>
          <Select label="Banca" name="banca" value={selecionada.banca.id} disabled={publicando}
            onChange={(valor) => { setBancaId(valor); setMensagem(undefined); setErroPublicacao('') }}
            options={(dados ?? []).map(({ banca, tcc }) => ({ value: banca.id, label: `${tcc.titulo} · ${formatarHorario(banca.dataHoraInicio)}` }))} />
          <Card title={selecionada.tcc.titulo}>
            <p className="mb-2">
              {formatarHorario(selecionada.banca.dataHoraInicio)} · {rotulosPapel[selecionada.membro.papel]}{' '}
              <Badge>{statusBanca[selecionada.banca.status]}</Badge>
            </p>
            <p className="mb-2">PDF avaliado: versão {selecionada.arquivo.versao} · {selecionada.arquivo.nomeOriginal}</p>
            <p className="mb-2">Avaliações dos titulares: {selecionada.titularesAvaliados} de {selecionada.titulares}</p>
            {selecionada.banca.resultado && selecionada.banca.notaFinal !== undefined && (
              <p className="mb-2"><strong>{rotulosResultado[selecionada.banca.resultado]}</strong> · Nota final {formatarNota.format(selecionada.banca.notaFinal)} · <Link to={`/professor/atas/${selecionada.banca.id}`}>Ver ata</Link></p>
            )}
            {selecionada.podeConcluir && (
              <Button onClick={publicar} disabled={publicando}>{publicando ? 'Publicando…' : 'Concluir publicação do resultado'}</Button>
            )}
          </Card>
          {selecionada.avaliacao
            ? <Card title="Sua avaliação">
                <p>Nota: {formatarNota.format(selecionada.avaliacao.nota)} · Correções exigidas: {selecionada.avaliacao.exigeCorrecoes ? 'Sim' : 'Não'}</p>
                <p className="mb-0 text-break" style={{ whiteSpace: 'pre-wrap' }}>{selecionada.avaliacao.parecer}</p>
              </Card>
            : selecionada.podeRegistrar
              ? <FormularioAvaliacao key={selecionada.banca.id} usuarioId={id} participacao={selecionada} atualizar={atualizar} />
              : selecionada.banca.status !== 'CANCELADA' && selecionada.banca.status !== 'REALIZADA' &&
                <Alert>A avaliação fica disponível após a confirmação da banca.</Alert>}
        </>
      )}
    </div>
  )
}
