import { useCallback } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import { formatarHorario, statusBanca } from '../models/agendamento'
import { formatarNota, rotulosResultado } from '../models/resultadoBanca'
import { carregarResultadosAluno } from '../services/fluxoAvaliacao'
import type { Sessao } from './Area'
import { useConsulta } from './useConsulta'

export default function ResultadosBanca() {
  const { id } = useOutletContext<Sessao>()
  const consultar = useCallback(() => carregarResultadosAluno(id), [id])
  const { dados, erro, carregando, recarregar } = useConsulta(consultar)

  return (
    <div className="d-grid gap-3">
      <h1 className="h3 mb-0">Resultados de banca</h1>
      {carregando && <p role="status">Carregando resultados…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button variant="outline-danger" onClick={recarregar}>Tentar novamente</Button></Alert>}
      {dados?.length === 0 && <Alert>Você ainda não tem bancas para consultar.</Alert>}
      {dados?.map(({ banca, tcc }) => (
        <Card key={banca.id} title={tcc.titulo}>
          <p>{formatarHorario(banca.dataHoraInicio)} · <Badge>{statusBanca[banca.status]}</Badge></p>
          {banca.resultado && banca.notaFinal !== undefined ? (
            <div className="d-flex align-items-center flex-wrap gap-3">
              <div><span className="fw-semibold">Nota final:</span> {formatarNota.format(banca.notaFinal)}</div>
              <Badge variant={banca.resultado === 'REPROVADO' ? 'danger' : banca.resultado === 'APROVADO' ? 'success' : 'warning'}>
                {rotulosResultado[banca.resultado]}
              </Badge>
              <Link to={`/aluno/atas/${banca.id}`}>Ver ata</Link>
            </div>
          ) : <p className="text-body-secondary mb-0">Resultado ainda não publicado.</p>}
        </Card>
      ))}
    </div>
  )
}
