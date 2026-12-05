import { useState } from 'react'
import type { FormEvent } from 'react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import type { Usuario } from '../models/Usuario'
import { usuarioService } from '../services/usuarioService'
import { mensagemErro } from '../services/mensagemErro'

interface LoginProps {
  entrar: (usuario: Usuario) => void
}

export default function Login({ entrar }: LoginProps) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [validar, setValidar] = useState(false)
  const [erro, setErro] = useState('')
  const emailNormalizado = email.trim().toLowerCase()
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setValidar(true)
    setErro('')
    if (!emailValido || !senha || enviando) return

    setEnviando(true)
    try {
      const contas = await usuarioService.listar({ email: emailNormalizado })
      const usuario = contas.find((conta) => conta.senha === senha)
      if (!usuario) {
        setErro('E-mail ou senha inválidos.')
      } else if (!usuario.ativo) {
        setErro('Esta conta está inativa.')
      } else {
        entrar(usuario)
      }
    } catch (falha) {
      setErro(mensagemErro(falha))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="row g-0 min-vh-100 bg-body-tertiary">
      <div className="col-md-5 bg-primary bg-gradient text-white d-flex flex-column justify-content-center p-4 p-lg-5">
        <div className="display-6 fw-semibold">BancaTCC</div>
        <p className="mb-0 mt-2">Sistema acadêmico de agendamento de bancas de TCC</p>
      </div>
      <div className="col-md-7 d-flex align-items-center justify-content-center p-4">
        <div className="w-100" style={{ maxWidth: '26rem' }}>
          <Card>
            <h1 className="h4 mb-3">Entrar</h1>
            {erro && <Alert variant="danger">{erro}</Alert>}
            <form onSubmit={enviar} noValidate>
              <fieldset disabled={enviando} className="d-grid gap-3">
                <Input label="E-mail" name="email" type="email" value={email} onChange={setEmail} required autoComplete="username"
                  error={validar && !emailValido ? 'Informe um e-mail válido.' : undefined} />
                <Input label="Senha" name="senha" type="password" value={senha} onChange={setSenha} required autoComplete="current-password"
                  error={validar && !senha ? 'Informe a senha.' : undefined} />
                <Button type="submit">{enviando ? 'Entrando…' : 'Entrar'}</Button>
              </fieldset>
            </form>
          </Card>
        </div>
      </div>
    </main>
  )
}
