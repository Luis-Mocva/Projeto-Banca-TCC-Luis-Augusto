import { useCallback } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Table from '../components/Table'
import type { TableColumn } from '../components/Table'
import { formatarHorario, modalidades } from '../models/agendamento'
import { ehTitular, formatarNota, rotulosPapel, rotulosResultado } from '../models/resultadoBanca'
import { rotaPerfil } from '../rotas'
import { carregarAta } from '../services/fluxoAta'
import type { Sessao } from './Area'
import { useConsulta } from './useConsulta'
import './ata.css'

type Linha = Awaited<ReturnType<typeof carregarAta>>['composicao'][number]
const colunas: TableColumn<Linha>[] = [
  { key: 'nome', header: 'Membro', render: (linha) => linha.nome },
  { key: 'papel', header: 'Papel', render: (linha) => rotulosPapel[linha.papel] },
  { key: 'nota', header: 'Nota', render: (linha) => linha.avaliacao ? formatarNota.format(linha.avaliacao.nota) : '—' },
  { key: 'parecer', header: 'Parecer', render: (linha) => <span className="text-break" style={{ whiteSpace: 'pre-wrap' }}>{linha.avaliacao?.parecer || '—'}</span> },
  { key: 'correcoes', header: 'Correções', render: (linha) => linha.avaliacao ? linha.avaliacao.exigeCorrecoes ? 'Sim' : 'Não' : '—' },
]

export default function Ata() {
  const sessao = useOutletContext<Sessao>()
  const { bancaId } = useParams()
  const consultar = useCallback(async () => {
    const id = Number(bancaId)
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('Identificador de banca inválido.')
    return carregarAta(id, { id: sessao.id, perfil: sessao.perfil })
  }, [bancaId, sessao.id, sessao.perfil])
  const { dados, carregando, erro } = useConsulta(consultar)
  const volta = sessao.perfil === 'ALUNO' ? '/resultados' : sessao.perfil === 'PROFESSOR' ? '/avaliacoes' : '/bancas'

  return (
    <>
      <div className="d-print-none d-flex align-items-center gap-3 mb-3">
        <Link to={rotaPerfil[sessao.perfil] + volta}>Voltar</Link>
        {dados && <Button onClick={() => window.print()}>Imprimir ata</Button>}
      </div>
      {carregando && <p role="status">Carregando ata…</p>}
      {erro && <Alert variant="danger">{erro}</Alert>}
      {dados && (
        <article className="ata-banca bg-white border rounded p-3 p-md-4">
          <h1 className="h3">Ata de defesa de TCC</h1>
          <h2 className="h5 mb-3">{dados.tcc.titulo}</h2>
          <dl className="row">
            <dt className="col-sm-3">Estudante</dt><dd className="col-sm-9">{dados.estudante}</dd>
            <dt className="col-sm-3">Data e horário</dt><dd className="col-sm-9">{formatarHorario(dados.banca.dataHoraInicio)}</dd>
            <dt className="col-sm-3">Modalidade</dt><dd className="col-sm-9">{modalidades[dados.banca.modalidade]}{dados.sala ? ` · ${dados.sala.nome}` : ''}</dd>
            <dt className="col-sm-3">PDF avaliado</dt><dd className="col-sm-9">Versão {dados.pdf.versao} · {dados.pdf.nomeOriginal}</dd>
          </dl>
          <h2 className="h5">Membros e avaliações</h2>
          <Table caption="Membros e avaliações" columns={colunas} data={dados.composicao} />
          <p className="mt-3"><strong>Média dos titulares:</strong> {formatarNota.format(dados.notaFinal)} · <strong>Resultado:</strong> {rotulosResultado[dados.resultado]}</p>
          <ul className="ata-assinaturas list-unstyled mt-5 mb-0">
            {dados.composicao.filter(ehTitular).map((membro) => <li key={membro.id} className="border-top pt-2 mb-4">{membro.nome} · {rotulosPapel[membro.papel]}</li>)}
          </ul>
        </article>
      )}
    </>
  )
}
