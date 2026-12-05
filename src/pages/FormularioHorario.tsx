import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import { exigeLink, exigeSala, inicioEmMs, linkRemotoValido, modalidades } from '../models/agendamento'
import type { HorarioBanca } from '../models/agendamento'
import type { ModalidadeBanca } from '../models/Banca'
import type { Sala } from '../models/Sala'

interface FormularioHorarioProps {
  salas: Sala[]
  inicial?: HorarioBanca
  ocupado: boolean
  acao: string
  salvar: (horario: HorarioBanca) => Promise<void>
  cancelar?: () => void
  horarios?: (dia: string, duracao: number, salaId?: number) => string[]
  children?: ReactNode
}

export default function FormularioHorario({ salas, inicial, ocupado, acao, salvar, cancelar, horarios, children }: FormularioHorarioProps) {
  const [inicio, setInicio] = useState(inicial?.dataHoraInicio.slice(0, 16) ?? '')
  const [dia, setDia] = useState('')
  const [duracao, setDuracao] = useState(String(inicial?.duracaoMinutos ?? 60))
  const [modalidade, setModalidade] = useState<ModalidadeBanca>(inicial?.modalidade ?? 'PRESENCIAL')
  const [sala, setSala] = useState(inicial?.salaId?.toString() ?? '')
  const [link, setLink] = useState(inicial?.linkRemoto ?? '')
  const [validar, setValidar] = useState(false)
  const salaObrigatoria = exigeSala(modalidade)
  const linkObrigatorio = exigeLink(modalidade)
  const duracaoMinutos = Number(duracao)
  const duracaoValida = Number.isSafeInteger(duracaoMinutos) && duracaoMinutos > 0
  const salaValida = !salaObrigatoria || salas.some(({ id }) => id === Number(sala))
  const linkValido = !linkObrigatorio || linkRemotoValido(link.trim())
  const livres = horarios?.(dia, duracaoMinutos, salaObrigatoria ? Number(sala) || undefined : undefined)
  const inicioValido = Number.isFinite(inicioEmMs(inicio)) && (!livres || livres.includes(inicio))

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (ocupado) return
    setValidar(true)
    if (!inicioValido || !duracaoValida || !salaValida || !linkValido) return
    void salvar({
      dataHoraInicio: inicio, duracaoMinutos, modalidade,
      salaId: salaObrigatoria ? Number(sala) : undefined,
      linkRemoto: linkObrigatorio ? link.trim() : undefined,
    })
  }

  return (
    <form onSubmit={enviar} noValidate>
      <fieldset className="d-grid gap-3" disabled={ocupado}>
        {children}
        <div className="row g-3">
          <div className="col-md-7">{livres
            ? <Input label="Data da banca" name="dia" value={dia} onChange={setDia} required type="date" />
            : <Input label="Data e hora da banca" name="inicio" value={inicio} onChange={setInicio} required type="datetime-local"
                error={validar && !inicioValido ? 'Informe a data e a hora.' : undefined} />}</div>
          <div className="col-md-5"><Input label="Duração (minutos)" name="duracao" value={duracao} onChange={setDuracao} required type="number" min={1} step={1}
            error={validar && !duracaoValida ? 'Informe um número inteiro maior que zero.' : undefined} /></div>
        </div>
        <Select label="Modalidade" name="modalidade" value={modalidade} options={Object.entries(modalidades).map(([value, label]) => ({ value, label }))}
          onChange={(valor) => { if (valor === 'PRESENCIAL' || valor === 'REMOTA' || valor === 'HIBRIDA') setModalidade(valor) }} />
        {salaObrigatoria && <Select label="Sala" name="sala" value={sala} onChange={setSala} required
          options={[{ value: '', label: 'Selecione', disabled: true }, ...salas.map(({ id, nome, bloco }) => ({ value: id, label: `${nome} · Bloco ${bloco}` }))]}
          error={validar && !salaValida ? 'Selecione a sala.' : undefined} />}
        {linkObrigatorio && <Input label="Link remoto" name="link" type="url" value={link} onChange={setLink} required
          error={validar && !linkValido ? 'Informe um endereço HTTP ou HTTPS válido.' : undefined} />}
        {livres && <Select label="Horário livre em comum" name="inicio" value={inicioValido ? inicio : ''} onChange={setInicio} required
          options={[{ value: '', label: 'Selecione', disabled: true }, ...livres.map((value) => ({ value, label: value.slice(11) }))]}
          error={validar && !inicioValido ? 'Selecione um horário em comum.' : undefined} />}
        {livres && !livres.length && <p className="small text-body-secondary mb-0">
          {dia ? 'Nenhum horário em comum para essa data, duração e composição.' : 'Escolha os membros e a data para consultar os horários livres.'}
        </p>}
        <div className="d-flex flex-wrap gap-2">
          {cancelar && <Button onClick={cancelar} variant="outline-secondary">Voltar</Button>}
          <Button type="submit">{ocupado ? 'Salvando…' : acao}</Button>
        </div>
      </fieldset>
    </form>
  )
}
