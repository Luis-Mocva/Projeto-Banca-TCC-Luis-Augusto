import { useState } from 'react'
import type { FormEvent } from 'react'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import type { TableColumn } from '../components/Table'
import type { Sala } from '../models/Sala'
import { bancaService } from '../services/bancaService'
import { salaService } from '../services/salaService'
import Cadastro from './Cadastro'
import type { CadastroFormProps } from './Cadastro'

const colunas: TableColumn<Sala>[] = [
  { key: 'nome', header: 'Nome', render: (sala) => sala.nome },
  { key: 'bloco', header: 'Bloco', render: (sala) => sala.bloco },
  { key: 'capacidade', header: 'Capacidade', render: (sala) => sala.capacidade },
  { key: 'projetor', header: 'Projetor', render: (sala) => <Badge variant={sala.possuiProjetor ? 'success' : 'secondary'}>{sala.possuiProjetor ? 'Sim' : 'Não'}</Badge> },
]

function SalaForm({ registro, ocupado, salvar, cancelar }: CadastroFormProps<Sala>) {
  const [nome, setNome] = useState(registro?.nome ?? '')
  const [bloco, setBloco] = useState(registro?.bloco ?? '')
  const [capacidade, setCapacidade] = useState(registro?.capacidade.toString() ?? '')
  const [projetor, setProjetor] = useState(registro?.possuiProjetor ? 'sim' : 'nao')
  const [validar, setValidar] = useState(false)
  const capacidadeNumerica = Number(capacidade)
  const capacidadeValida = Number.isSafeInteger(capacidadeNumerica) && capacidadeNumerica > 0

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setValidar(true)
    if (!nome.trim() || !bloco.trim() || !capacidadeValida) return
    void salvar({ nome: nome.trim(), bloco: bloco.trim(), capacidade: capacidadeNumerica, possuiProjetor: projetor === 'sim' })
  }

  return (
    <form onSubmit={enviar} noValidate>
      <fieldset disabled={ocupado} className="d-grid gap-3">
        <Input label="Nome" name="nome" required value={nome} onChange={setNome} error={validar && !nome.trim() ? 'Informe o nome.' : undefined} />
        <Input label="Bloco" name="bloco" required value={bloco} onChange={setBloco} error={validar && !bloco.trim() ? 'Informe o bloco.' : undefined} />
        <Input label="Capacidade" name="capacidade" type="number" min={1} step={1} required value={capacidade} onChange={setCapacidade} error={validar && !capacidadeValida ? 'Informe um número inteiro maior que zero.' : undefined} />
        <Select label="Possui projetor?" name="projetor" value={projetor} onChange={setProjetor} options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]} />
        <div className="d-flex justify-content-end gap-2">
          <Button variant="outline-secondary" onClick={cancelar}>Cancelar</Button>
          <Button type="submit">{ocupado ? 'Salvando…' : 'Salvar'}</Button>
        </div>
      </fieldset>
    </form>
  )
}

async function excluirSala(id: number) {
  if ((await bancaService.listar({ salaId: id })).length) {
    throw new Error('Esta sala está vinculada a uma banca e não pode ser excluída.')
  }
  await salaService.excluir(id)
}

export default function Salas() {
  return <Cadastro titulo="Salas" entidade="sala" colunas={colunas} Formulario={SalaForm} {...salaService} excluir={excluirSala} />
}
