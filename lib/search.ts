// Utilitários de busca insensível a acentos, sem alterar o banco de dados.
//
// O operador ilike do Postgres ignora maiúsculas/minúsculas, mas NÃO ignora
// acentos: "secretario" não encontra "Secretário" e "Simoes" não encontra
// "Simões". Para contornar isso sem criar extensões ou funções no banco,
// cada letra que pode ter acento vira o curinga "_" (qualquer caractere) no
// padrão enviado ao Supabase, e depois o resultado é conferido no navegador
// comparando os textos já sem acentos.

export function normalize(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Divide o texto digitado em palavras, removendo pontuação e símbolos. */
export function tokenize(value: string): string[] {
  return normalize(value)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter((token) => token.length >= 2);
}

/** Converte uma palavra já normalizada em padrão ilike tolerante a acentos. */
export function accentPattern(token: string): string {
  return `%${token.replace(/[aeiouycn]/g, "_")}%`;
}

/** Confere se todas as palavras aparecem em algum dos textos (sem acentos). */
export function matchesAll(tokens: string[], ...fields: (string | null | undefined)[]) {
  const haystack = fields.map(normalize).join(" ");
  return tokens.every((token) => haystack.includes(token));
}
