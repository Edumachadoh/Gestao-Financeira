import type { Membro } from '../types'

/*
 * Quem pode fazer o quê. Funções puras usadas em dois lugares:
 * - na tela, para mostrar ou esconder controles;
 * - no serviço provisório, que imita o servidor e recusa o que não é permitido.
 * Importante para o back-end: esconder um botão NÃO é segurança. A API em C# precisa repetir
 * estas regras usando o usuário do token JWT, nunca um "responsavelId" vindo do navegador.
 */

export function ehAdministrador(usuario: Pick<Membro, 'papel'> | undefined): boolean {
  return usuario?.papel === 'administrador'
}

/**
 * Em nome de quem a conta nova fica.
 * Administrador escolhe qualquer pessoa da casa (ele organiza as contas da família);
 * membro comum só cadastra no próprio nome, qualquer que seja o id que chegar.
 */
export function responsavelDaNovaConta(usuario: Membro, escolhidoId: string, membros: Membro[]): string {
  if (!ehAdministrador(usuario)) return usuario.id
  // Só quem está ativo no app: quem saiu ou ainda não aceitou o convite não veria a conta.
  return membros.some((m) => m.id === escolhidoId && !m.removido && !m.convitePendente) ? escolhidoId : usuario.id
}

/** Administrador remove outras pessoas; ninguém remove a si mesmo (para isso existe "Excluir minha conta"). */
export function podeRemover(usuario: Membro | undefined, alvo: Membro): boolean {
  return ehAdministrador(usuario) && alvo.id !== usuario?.id && !alvo.removido && !alvo.convitePendente
}

/**
 * Pode sair da casa / excluir a própria conta?
 * O último administrador não pode sair deixando outras pessoas: a casa ficaria sem ninguém
 * para convidar, mudar a renda etc. Ele precisa antes tornar outra pessoa administradora.
 */
export function podeExcluirConta(usuario: Membro, membros: Membro[]): { ok: true } | { ok: false; motivo: string } {
  const outros = membros.filter((m) => m.id !== usuario.id && !m.removido)
  const outrosAdmins = outros.filter((m) => ehAdministrador(m) && !m.convitePendente)
  if (ehAdministrador(usuario) && outros.length > 0 && outrosAdmins.length === 0) {
    return {
      ok: false,
      motivo: 'Você é a única pessoa administradora. Antes de sair, outra pessoa da casa precisa virar administradora.',
    }
  }
  return { ok: true }
}
