import type { Notificacao } from '../models/Notificacao'
import { criarServico } from './api'

export const notificacaoService = criarServico<Notificacao>('/notificacoes')
