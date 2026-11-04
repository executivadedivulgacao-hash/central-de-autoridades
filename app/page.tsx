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
  const [items, setItems] = useState<Authority[]>([]);
  const [message, setMessage] = useState("Digite o nome de uma autoridade ou um cargo para começar.");
  const [loading, setLoading] = useState(false);

  async function search() {
    const value = term.trim();
    if (!value) {
      setMessage("Digite um nome ou cargo para pesquisar.");
      setItems([]);
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from("autoridades")
        .select("id,nome_completo,cargo,situacao,orgao_id")
        .or(`nome_completo.ilike.%${value}%,cargo.ilike.%${value}%`)
        .limit(20);

      if (error) throw error;
      setItems(data ?? []);
      setMessage(data?.length ? "" : "Nenhum resultado encontrado. Tente outro termo.");
    } catch (err) {
      setItems([]);
      setMessage(err instanceof Error ? err.message : "Não foi possível realizar a busca.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="/">Central de Autoridades</a>
        <span className="tag">INFORMAÇÃO INSTITUCIONAL</span>
      </header>

      <section className="hero">
        <div className="eyebrow">PESQUISA INSTITUCIONAL</div>
        <h1>Encontre autoridades e contatos institucionais em um só lugar.</h1>
        <p className="intro">Pesquise por nome ou cargo e consulte informações públicas de forma organizada.</p>

        <div className="searchbox">
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="Digite o nome ou cargo da autoridade"
            aria-label="Nome ou cargo da autoridade"
          />
          <button onClick={search} disabled={loading}>{loading ? "Pesquisando..." : "Pesquisar"}</button>
        </div>
        <p className="hint">A busca exibirá somente os dados básicos autorizados no banco de dados.</p>
      </section>

      <section className="results">
        <div className="sectionhead">
          <div>
            <div className="eyebrow">RESULTADOS</div>
            <h2>Autoridades encontradas</h2>
          </div>
          <span className="count">{items.length} resultado(s)</span>
        </div>

        {message && <div className="notice">{message}</div>}

        <div className="cards">
          {items.map((item) => (
            <article className="person" key={item.id}>
              <div className="avatar">{item.nome_completo?.slice(0, 1) ?? "A"}</div>
              <div className="personinfo">
                <h3>{item.nome_completo}</h3>
                <p>{item.cargo || "Cargo não informado"}</p>
                <span className="status">{item.situacao || "Situação não informada"}</span>
              </div>
              <div className="locked">
                <span aria-hidden="true">🔒</span>
                <strong>Contato institucional</strong>
                <small>Área reservada</small>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="plans">
        <div className="eyebrow">ACESSO COMPLETO</div>
        <h2>Tenha acesso às informações institucionais completas</h2>
        <p>Os planos de assinatura serão disponibilizados após a configuração segura do cadastro e dos pagamentos.</p>
        <div className="planrow">
          <div><strong>Plano mensal</strong><span>Preço a definir</span></div>
          <div><strong>Plano anual</strong><span>Preço a definir</span></div>
        </div>
      </section>

      <footer>Central de Autoridades · Informações sujeitas à conferência nas fontes oficiais.</footer>
    </main>
  );
}