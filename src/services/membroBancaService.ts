import type { MembroBanca } from '../models/MembroBanca'
import { criarServico } from './api'

export const membroBancaService = criarServico<MembroBanca>('/membrosBanca')
