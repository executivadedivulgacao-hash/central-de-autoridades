
"use client";

import { useState } from "react";
import { getSupabase } from "../lib/supabase";

type Authority = {
  id: string;
  nome_completo: string;
  cargo: string | null;
  situacao: string | null;
  orgao_id: string | null;
};

export default function Home() {
  const [term, setTerm] = useState("");
  const [ministry, setMinistry] = useState("");
  const [unit, setUnit] = useState("");
  const [cargo, setCargo] = useState("");
  const [items, setItems] = useState<Authority[]>([]);
  const [message, setMessage] = useState(
    "Pesquise por nome ou cargo para encontrar uma autoridade."
  );
  const [loading, setLoading] = useState(false);

  async function search() {
    if (!term.trim() && !ministry && !unit && !cargo) {
      setMessage("Informe pelo menos um critério para pesquisar.");
      setItems([]);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const supabase = getSupabase();

      let query = supabase
        .from("autoridades")
        .select("id,nome_completo,cargo,situacao,orgao_id");

      if (term.trim()) {
        const value = term.trim().replace(/[%_,]/g, " ");
        query = query.or(
          `nome_completo.ilike.%${value}%,cargo.ilike.%${value}%`
        );
      }

      if (cargo) {
        query = query.ilike("cargo", `%${cargo}%`);
      }

      if (ministry) {
        query = query.eq("orgao_id", ministry);
      }

      const { data, error } = await query.limit(30);

      if (error) throw error;

      let results = data ?? [];

      if (unit) {
        results = results.filter(
          (item) => item.orgao_id === ministry
        );
      }

      setItems(results);
      setMessage(
        results.length
          ? ""
          : "Nenhum resultado encontrado. Tente outros critérios."
      );
    } catch (err) {
      setItems([]);
      setMessage(
        err instanceof Error
          ? err.message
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
            >
              <option value="">Todos os Ministérios</option>
            </select>
          </label>

          <label>
            Órgão / Unidade
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              <option value="">Selecione o Órgão</option>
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
                {item.nome_completo.slice(0, 1)}
              </div>
              <div className="person-info">
                <h3>{item.nome_completo}</h3>
                <p>{item.cargo || "Cargo não informado"}</p>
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
