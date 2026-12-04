import { describe, expect, it } from 'vitest'
import type { CategoriaPersonalizada } from '../types'
import { opcoesDeCategoria, sugerirDescricoes, validarNovaCategoria } from './categorias'
import { nomeDaConta } from './tiposConta'

const academia: CategoriaPersonalizada = { id: 'cat-1', nome: 'Academia', recorrentePadrao: true }

describe('validarNovaCategoria', () => {
  it('aceita um nome novo e limpa os espaços', () => {
    expect(validarNovaCategoria('  Escola   das crianças ', [])).toEqual({ ok: true, nome: 'Escola das crianças' })
  })
  it('recusa nome vazio ou longo demais', () => {
    expect(validarNovaCategoria('   ', []).ok).toBe(false)
    expect(validarNovaCategoria('x'.repeat(25), []).ok).toBe(false)
  })
  it('recusa nome igual a um tipo padrão, ignorando acento e maiúscula', () => {
    const r = validarNovaCategoria('FARMACIA', [])
    expect(r).toEqual({ ok: false, erro: 'Já existe a categoria "Farmácia". Escolha ela na lista.' })
  })
  it('recusa nome igual a uma categoria da família', () => {
    expect(validarNovaCategoria('academia', [academia]).ok).toBe(false)
  })
  it('ao renomear, a própria categoria não conta como repetida', () => {
    expect(validarNovaCategoria('ACADEMIA', [academia], 'cat-1')).toEqual({ ok: true, nome: 'ACADEMIA' })
  })
  it('nome de categoria excluída (arquivada) fica livre', () => {
    expect(validarNovaCategoria('Academia', [{ ...academia, arquivada: true }]).ok).toBe(true)
  })
})

describe('opcoesDeCategoria', () => {
  it('padrão visíveis → da família ativas → "Outros" por último', () => {
    const arquivada: CategoriaPersonalizada = { id: 'cat-2', nome: 'Pet', recorrentePadrao: false, arquivada: true }
    const chaves = opcoesDeCategoria([academia, arquivada], ['condominio', 'iptu']).map((o) => o.chave)

    expect(chaves).not.toContain('condominio')
    expect(chaves).not.toContain('iptu')
    expect(chaves).not.toContain('cat-2')
    expect(chaves.at(-2)).toBe('cat-1')
    expect(chaves.at(-1)).toBe('outros')
    expect(chaves).toHaveLength(14 - 2 + 1 + 1) // 14 padrão − 2 escondidos + Academia + Outros
  })
})

describe('sugerirDescricoes', () => {
  const historico = ['Faxina', 'Academia', 'faxina', 'Seguro do carro', 'Mensalidade da escola', 'Conserto', 'Dentista']

  it('sem nada digitado, mostra as mais recentes sem repetir, até o limite', () => {
    expect(sugerirDescricoes('', historico)).toEqual([
      'Faxina',
      'Academia',
      'Seguro do carro',
      'Mensalidade da escola',
      'Conserto',
    ])
  })
  it('filtra pelo trecho digitado, sem ligar para acento', () => {
    expect(sugerirDescricoes('ACAD', historico)).toEqual(['Academia'])
    expect(sugerirDescricoes('escóla', historico)).toEqual(['Mensalidade da escola'])
  })
  it('esconde a sugestão idêntica ao que já foi digitado', () => {
    expect(sugerirDescricoes('faxina', historico)).toEqual([])
  })
})

describe('nomeDaConta', () => {
  it('usa o nome do tipo, a descrição de "Outros" ou o nome da categoria', () => {
    expect(nomeDaConta({ tipo: 'luz' }, [])).toBe('Luz')
    expect(nomeDaConta({ tipo: 'outros', descricao: 'Faxina' }, [])).toBe('Faxina')
    expect(nomeDaConta({ tipo: 'outros' }, [])).toBe('Outros')
    expect(nomeDaConta({ tipo: 'personalizada', categoriaId: 'cat-1' }, [academia])).toBe('Academia')
  })
})
