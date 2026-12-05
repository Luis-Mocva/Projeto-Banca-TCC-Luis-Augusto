import type { Banca } from '../models/Banca'
import { criarServico } from './api'

export const bancaService = criarServico<Banca>('/bancas')
