import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import type { TableColumn } from '../components/Table'
import type { PeriodoLetivo } from '../models/PeriodoLetivo'
import { periodoService } from '../services/periodoService'
import { tccService } from '../services/tccService'
import Cadastro from './Cadastro'
import type { CadastroFormProps } from './Cadastro'

type DadosPeriodo = Omit<PeriodoLetivo, 'id'>
const camposData = [
  ['inicioAgendamento', 'Início do agendamento'],
  ['fimAgendamento', 'Fim do agendamento'],
  ['prazoEnvioPreBanca', 'Prazo do PDF pré-banca'],
  ['prazoEnvioVersaoFinal', 'Prazo da versão final'],
] as const

const formatarData = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' })

const colunas: TableColumn<PeriodoLetivo>[] = [
  { key: 'descricao', header: 'Período', render: (periodo) => periodo.descricao },
  ...camposData.map(([campo, header]) => ({
    key: campo,
    header,
    render: (periodo: PeriodoLetivo) => formatarData.format(new Date(periodo[campo])),
  })),
]

function PeriodoForm({ registro, ocupado, salvar, cancelar }: CadastroFormProps<PeriodoLetivo>) {
  const [dados, setDados] = useState<DadosPeriodo>(() => ({
    descricao: registro?.descricao ?? '',
    inicioAgendamento: registro?.inicioAgendamento ?? '',
    fimAgendamento: registro?.fimAgendamento ?? '',
    prazoEnvioPreBanca: registro?.prazoEnvioPreBanca ?? '',
    prazoEnvioVersaoFinal: registro?.prazoEnvioVersaoFinal ?? '',
  }))
  const [validar, setValidar] = useState(false)
  const erros: Partial<Record<keyof DadosPeriodo, string>> = {}
  if (!dados.descricao.trim()) erros.descricao = 'Informe o período.'
  for (const [campo] of camposData) {
    if (!dados[campo]) erros[campo] = 'Informe a data.'
  }
  if (dados.inicioAgendamento && dados.fimAgendamento && dados.fimAgendamento < dados.inicioAgendamento) {
    erros.fimAgendamento = 'O fim do agendamento deve ser igual ou posterior ao início.'
  }
  if (dados.prazoEnvioPreBanca && dados.prazoEnvioVersaoFinal && dados.prazoEnvioVersaoFinal < dados.prazoEnvioPreBanca) {
    erros.prazoEnvioVersaoFinal = 'O prazo final deve ser igual ou posterior ao prazo pré-banca.'
  }

  function alterar(campo: keyof DadosPeriodo, valor: string) {
    setDados((anterior) => ({ ...anterior, [campo]: valor }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setValidar(true)
    if (!Object.keys(erros).length) void salvar({ ...dados, descricao: dados.descricao.trim() })
  }

  return (
    <form onSubmit={enviar} noValidate>
      <fieldset disabled={ocupado} className="d-grid gap-3">
        <Input label="Período" name="descricao" placeholder="2027-1" required value={dados.descricao} onChange={(valor) => alterar('descricao', valor)} error={validar ? erros.descricao : undefined} />
        {camposData.map(([campo, label]) => (
          <Input key={campo} label={label} name={campo} type="date" required value={dados[campo]} onChange={(valor) => alterar(campo, valor)} error={validar ? erros[campo] : undefined} />
        ))}
        <div className="d-flex justify-content-end gap-2">
          <Button variant="outline-secondary" onClick={cancelar}>Cancelar</Button>
          <Button type="submit">{ocupado ? 'Salvando…' : 'Salvar'}</Button>
        </div>
      </fieldset>
    </form>
  )
}

async function excluirPeriodo(id: number) {
  if ((await tccService.listar({ periodoId: id })).length) {
    throw new Error('Este período está vinculado a um TCC e não pode ser excluído.')
  }
  await periodoService.excluir(id)
}

export default function Periodos() {
  return <Cadastro titulo="Períodos letivos" entidade="período" colunas={colunas} Formulario={PeriodoForm} {...periodoService} excluir={excluirPeriodo} />
}
