"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "../lib/supabase";
import { accentPattern, matchesAll, tokenize } from "../lib/search";

// Somente colunas públicas. Contatos (e-mail, telefone, ramal) não são
// solicitados aqui e continuam bloqueados para a chave pública no Supabase.
const PUBLIC_COLUMNS =
  "id,nome_completo,cargo,situacao,orgao_id,unidade_id,unidade:unidades(nome),orgao:orgaos(nome)";
const MAX_RESULTS = 30;

type Ministry = {
  id: number;
  nome: string;
};

type Unit = {
  id: number;
  orgao_id: number;
  unidade_pai_id: number | null;
  nome: string;
  tipo: string | null;
};

type Authority = {
  id: number;
  nome_completo: string;
  cargo: string | null;
  situacao: string | null;
  orgao_id: number | null;
  unidade_id: number | null;
  unidade: { nome: string } | null;
  orgao: { nome: string } | null;
};

export default function Home() {
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [ministry, setMinistry] = useState("");
  const [unit, setUnit] = useState("");
  const [term, setTerm] = useState("");
  const [cargo, setCargo] = useState("");
  const [items, setItems] = useState<Authority[]>([]);
  const [message, setMessage] = useState(
    "Selecione os filtros ou pesquise por nome ou cargo."
  );
  const [loading, setLoading] = useState(false);
  const [loadingMinistries, setLoadingMinistries] = useState(true);

  useEffect(() => {
    async function loadMinistries() {
      try {
        const supabase = getSupabase();
        const { data, error } = await supabase
          .from("orgaos")
          .select("id,nome")
          .eq("esfera", "federal")
          .order("nome");

        if (error) throw error;
        setMinistries(data ?? []);
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os ministérios."
        );
      } finally {
        setLoadingMinistries(false);
      }
    }

    loadMinistries();
  }, []);

  useEffect(() => {
    async function loadUnits() {
      setUnits([]);
      setUnit("");

      if (!ministry) return;

      try {
        const supabase = getSupabase();
        const { data, error } = await supabase
          .from("unidades")
          .select("id,orgao_id,unidade_pai_id,nome,tipo")
          .eq("orgao_id", Number(ministry))
          .order("nome");

        if (error) throw error;
        setUnits(data ?? []);
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as unidades."
        );
      }
    }

    loadUnits();
  }, [ministry]);

  async function search() {
    if (!tokenize(term).length && !ministry && !unit && !cargo) {
      setMessage("Informe pelo menos um critério para pesquisar.");
      setItems([]);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const supabase = getSupabase();

      const tokens = tokenize(term);
      const cargoTokens = tokenize(cargo);

      let query = supabase.from("autoridades").select(PUBLIC_COLUMNS);

      // Cada palavra digitada precisa aparecer no nome OU no cargo.
      // Grupos .or() encadeados são combinados com E pelo PostgREST.
      for (const token of tokens) {
        const pattern = accentPattern(token);
        query = query.or(
          `nome_completo.ilike.${pattern},cargo.ilike.${pattern}`
        );
      }

      if (ministry) {
        query = query.eq("orgao_id", Number(ministry));
      }

      if (unit) {
        query = query.eq("unidade_id", Number(unit));
      }

      for (const token of cargoTokens) {
        query = query.ilike("cargo", accentPattern(token));
      }

      const { data: rows, error } = await query
        .order("nome_completo")
        .limit(MAX_RESULTS * 3)
        .returns<Authority[]>();

      if (error) throw error;

      // Remove falsos positivos do curinga, comparando sem acentos.
      const data = (rows ?? [])
        .filter(
          (row) =>
            matchesAll(tokens, row.nome_completo, row.cargo) &&
            matchesAll(cargoTokens, row.cargo)
        )
        .slice(0, MAX_RESULTS);

      setItems(data);
      setMessage(
        data.length
          ? ""
          : "Nenhum resultado encontrado. Tente outros critérios."
      );
    } catch (error) {
      setItems([]);
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar a pesquisa."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header className="site-header">
        <a href="/" className="brand">
          <span className="brand-symbol">CA</span>
          <span>
            <strong>Central de Autoridades</strong>
            <small>DIRETÓRIO DE CONTATOS INSTITUCIONAIS</small>
          </span>
        </a>
        <a href="#planos" className="login-link">♟ Entrar</a>
      </header>

      <nav className="main-nav">
        <a href="/">⌂ Início</a>
        <a href="#pesquisa">▦ Ministérios</a>
        <a href="#pesquisa">◇ Órgãos</a>
        <a href="#resultados">♟ Autoridades</a>
        <a href="#planos">▤ Planos e Preços</a>
        <a href="#ajuda">ⓘ Ajuda</a>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">DIRETÓRIO INSTITUCIONAL</div>
          <h1>
            Encontre os contatos de autoridades da Administração Pública Federal
          </h1>
          <p>
            Pesquisa rápida, informações confiáveis e organizadas para
            facilitar o trabalho da sua secretaria.
          </p>
        </div>
      </section>

      <section className="search-panel" id="pesquisa">
        <h2>⌕ Pesquisar Autoridade</h2>

        <div className="search-grid">
          <label>
            Ministério
            <select
              value={ministry}
              onChange={(e) => setMinistry(e.target.value)}
              disabled={loadingMinistries}
            >
              <option value="">
                {loadingMinistries ? "Carregando..." : "Todos os Ministérios"}
              </option>
              {ministries.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </label>

          <label>
            Órgão / Unidade
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              disabled={!ministry}
            >
              <option value="">Todas as unidades</option>
              {units.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </label>

          <label>
            Nome da Autoridade
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && search()}
              placeholder="Digite o nome"
            />
          </label>

          <label>
            Cargo
            <select
              value={cargo}
              onChange={(e) => setCargo(e.target.value)}
            >
              <option value="">Todos os cargos</option>
              <option value="Ministro">Ministro</option>
              <option value="Secretário">Secretário</option>
              <option value="Diretor">Diretor</option>
              <option value="Assessor">Assessor</option>
              <option value="Chefe">Chefe</option>
            </select>
          </label>

          <button onClick={search} disabled={loading}>
            {loading ? "Buscando..." : "⌕ Buscar"}
          </button>
        </div>

        <p className="search-hint">
          Os resultados exibem informações básicas. Os contatos completos
          dependem do acesso autorizado.
        </p>
      </section>

      <section className="benefits">
        <article>
          <span>▤</span>
          <strong>Base organizada</strong>
          <p>Contatos institucionais reunidos em um só lugar</p>
        </article>
        <article>
          <span>ϟ</span>
          <strong>Agilidade</strong>
          <p>Encontre rapidamente a autoridade que precisa</p>
        </article>
        <article>
          <span>◇</span>
          <strong>Acesso protegido</strong>
          <p>Detalhes completos conforme o plano</p>
        </article>
        <article>
          <span>⌘</span>
          <strong>Visão hierárquica</strong>
          <p>Ministérios, órgãos, unidades e autoridades</p>
        </article>
      </section>

      <section className="results" id="resultados">
        <div className="section-head">
          <div>
            <span className="eyebrow">RESULTADOS</span>
            <h2>Autoridades encontradas</h2>
          </div>
          <span>{items.length} resultado(s)</span>
        </div>

        {message && <div className="notice">{message}</div>}

        <div className="cards">
          {items.map((item) => (
            <article className="person" key={item.id}>
              <div className="avatar">
                {item.nome_completo?.slice(0, 1) ?? "A"}
              </div>
              <div className="person-info">
                <h3>{item.nome_completo}</h3>
                <p>{item.cargo || "Cargo não informado"}</p>
                {(item.unidade?.nome || item.orgao?.nome) && (
                  <small>
                    {[item.unidade?.nome, item.orgao?.nome]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                )}
                <small>{item.situacao || "Situação não informada"}</small>
              </div>
              <div className="locked">
                <strong>🔒 Contato institucional</strong>
                <small>Área reservada</small>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="plans" id="planos">
        <span className="eyebrow">ACESSO COMPLETO</span>
        <h2>Tenha a Central de Autoridades ao seu alcance</h2>
        <p>
          Consulte informações institucionais organizadas e encontre
          rapidamente os contatos de que precisa.
        </p>
        <div className="plan-row">
          <article>
            <strong>Plano mensal</strong>
            <span>Em breve</span>
          </article>
          <article>
            <strong>Plano anual</strong>
            <span>Em breve</span>
          </article>
        </div>
      </section>

      <footer id="ajuda">
        Central de Autoridades · Informações sujeitas à conferência nas fontes oficiais.
      </footer>
    </main>
  );
}
