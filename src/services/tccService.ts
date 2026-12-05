import type { Tcc } from '../models/Tcc'
import { criarServico } from './api'

export const tccService = criarServico<Tcc>('/tccs')
